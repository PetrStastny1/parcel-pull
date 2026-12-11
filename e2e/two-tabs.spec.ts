import type { Page } from '@playwright/test'
import { levels } from '../src/levels/index.ts'
import { expect, test } from './fixtures.ts'

const saveKey = 'parcel-pull.save'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

function seed(page: Page, saved: object) {
  return page.evaluate(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)), { key: saveKey, saved })
}

function stored(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), saveKey)
}

// Holds the save's lock, so the writes of both tabs queue up behind it and then really follow each other.
async function holdLock(page: Page) {
  await page.evaluate((key) => new Promise<void>((held) => {
    void navigator.locks.request(key, () => new Promise<void>((release) => {
      Object.assign(window, { releaseLock: release })
      held()
    }))
  }), saveKey)
  return {
    waiting: () => page.evaluate(async (key) => (await navigator.locks.query()).pending?.filter(({ name }) => name === key).length, saveKey),
    release: () => page.evaluate(() => (window as unknown as { releaseLock: () => void }).releaseLock()),
  }
}

test('two tabs buying a hint at the same moment pay once and only one shows it', async ({ page, context }) => {
  const results = Object.fromEntries(levels.slice(0, 4).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
  await page.goto('/')
  // The new player's first board is saved before the seeded profile replaces the save.
  await expect.poll(async () => (await stored(page))?.run?.level).toBe(1)
  await seed(page, { version: 5, sound: false, hints: 0, results, streak: 0, coins: 25 })
  const other = await context.newPage()
  for (const tab of [page, other]) {
    await tab.goto('/')
    await tab.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(tab.locator('.level-label')).toHaveText('Level 5')
    await tab.locator('.act-hint').click()
    await expect(tab.getByRole('button', { name: 'Show for 20' })).toBeVisible()
  }

  const lock = await holdLock(page)
  await page.getByRole('button', { name: 'Show for 20' }).click()
  await expect.poll(lock.waiting).toBe(1)
  await other.getByRole('button', { name: 'Show for 20' }).click()
  await expect.poll(lock.waiting).toBe(2)
  await lock.release()

  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(other.getByRole('dialog').getByText("You have 5 coins, you need 20.")).toBeVisible()
  await expect(other.getByRole('button', { name: 'Show for 20' })).toHaveCount(0)
  await expect(other.locator('.hint-magnet')).toHaveCount(0)
  expect((await stored(page)).coins).toBe(5)
})

// Both tabs call the saving function the screens use, so their writes can wait for the lock at the same moment.
function write(page: Page, change: object) {
  return page.evaluate(async (change) => {
    const [storage, campaign] = ['/src/game/storage.ts', '/src/levels/index.ts']
    const { readProgress, writeProgress } = await import(storage)
    const { levels } = await import(campaign)
    const { progress } = readProgress(levels)
    const { doubled, purchased } = await writeProgress(levels, progress, change)
    return { doubled, purchased }
  }, change)
}

test('two tabs doubling the same win or buying the same look at the same moment get it once', async ({ page, context }) => {
  const other = await context.newPage()
  await page.goto('/')
  // A new player's first board saves itself once it loads. Landing after the win below, it would end that win's offer,
  // so it is let in first; the other tab then finds a save and stops at the title.
  await expect.poll(async () => (await stored(page))?.run?.level).toBe(1)
  await other.goto('/')
  await expect(other.getByRole('button', { name: 'Continue', exact: true })).toBeVisible()
  await write(page, {
    run: { level: 1, positions: { A: -1, B: -1, C: -1 }, history: [levels[0].initial], won: true },
    result: { level: 1, moves: levels[0].minimum, stars: 3 },
  })
  const { doubling } = await stored(page)
  expect(doubling).toEqual({ id: 1, level: 1, coins: 15 })

  const together = async (change: object) => {
    const lock = await holdLock(page)
    const writes = [write(page, change), write(other, change)]
    await expect.poll(lock.waiting).toBe(2)
    await lock.release()
    return Promise.all(writes)
  }
  const doubled = await together({ doubleCoins: doubling.id })
  expect(doubled.map((change) => change.doubled).sort()).toEqual([0, 15])
  expect((await stored(page)).coins).toBe(30)

  await seed(page, { ...await stored(page), coins: 120 })
  const bought = await together({ buyItem: 'parcel-2' })
  expect(bought.map((change) => change.purchased).sort()).toEqual([false, true])
  expect(await stored(page)).toMatchObject({ coins: 70, owned: ['parcel-2'] })
})
