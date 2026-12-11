import { expect, test } from './fixtures.ts'
import type { Page } from '@playwright/test'
import { boards } from '../src/levels/boards.ts'
import { levels } from '../src/levels/index.ts'
import { shortestRoute } from '../tools/solver/solve.ts'

const progressKey = 'parcel-pull.save'
const completed = (count: number) => Object.fromEntries(levels.slice(0, count).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))

async function seed(page: Page, saved: { version: number; [field: string]: unknown }) {
  await page.addInitScript(({ key, saved }) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem(key, JSON.stringify(saved))
  }, { key: saved.version === 4 ? 'parcel-pull.profile' : progressKey, saved })
}

function statistic(page: Page, label: string) {
  return page.locator('.title-progress dt', { hasText: label }).locator('+ dd')
}

// Waits for each move, because a press during the slide of the previous one is ignored.
async function solve(page: Page, id: number) {
  for (const [index, { magnet }] of shortestRoute(boards[id - 1])!.moves.entries()) {
    await page.locator(`button[data-magnet="${magnet.id}"]`).click()
    await expect(page.locator('.moves-count')).toHaveText(String(index + 1))
    await expect.poll(() => page.locator('.board').evaluate((board) => board.getAnimations({ subtree: true })
      .filter((animation) => !(animation instanceof CSSAnimation || animation instanceof CSSTransition)).length)).toBe(0)
  }
}

function stored(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), progressKey)
}

test.describe('rewards', () => {
  test.use({ locale: 'en-US', reducedMotion: 'reduce' })

  test('opens a chest on the tenth level, grows the streak and shows both on the title', async ({ page }) => {
    await seed(page, { version: 4, sound: false, hints: 0, results: completed(9), streak: 2, coins: 0 })
    await page.goto('/')
    await expect(statistic(page, 'Win streak')).toHaveText('2')
    await expect(statistic(page, 'Coins')).toHaveText('0')
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(page.locator('.level')).toHaveText('Level 10')
    await solve(page, 10)

    const result = page.getByRole('dialog', { name: 'Level 10 done' })
    await expect(result.getByText('Streak 3')).toBeVisible()
    await expect(result.getByRole('img', { name: 'Stars: 3' })).toBeVisible()
    // The chest is paid with the win, but its coins show only on its own card.
    expect(await stored(page)).toMatchObject({ version: 5, streak: 3, coins: 100 + 15 })
    await expect(result.getByText('you have 15')).toBeVisible()
    // Reduced motion shows the result at once.
    expect(await result.locator('.won-trophy-box img').first().evaluate((star) => getComputedStyle(star).animationName)).toBe('none')
    await result.getByRole('button', { name: 'Open the chest', exact: true }).click()
    const chest = page.getByRole('dialog', { name: 'The chest is yours' })
    await expect(chest.getByText('+100')).toBeVisible()
    await expect(chest.getByText('you have 115')).toBeVisible()

    await chest.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(statistic(page, 'Win streak')).toHaveText('3')
    await expect(statistic(page, 'Coins')).toHaveText('115')
    await page.reload()
    await expect(statistic(page, 'Coins')).toHaveText('115')
    await expect(statistic(page, 'Win streak')).toHaveText('3')
  })

  test('a chest paid before a new game does not pay again on the same tenth level', async ({ page }) => {
    await seed(page, { version: 4, sound: false, hints: 0, results: completed(9), streak: 0, coins: 30, chestsOpened: 1 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await solve(page, 10)
    const result = page.getByRole('dialog', { name: 'Level 10 done' })
    await expect(result.getByText('in 10 levels')).toBeVisible()
    await expect(result.getByRole('button', { name: 'Open the chest' })).toHaveCount(0)
    expect(await stored(page)).toMatchObject({ coins: 30 + 15, chestsOpened: 1 })
  })

  test('counts down to the next chest after an ordinary win', async ({ page }) => {
    await seed(page, { version: 4, sound: false, hints: 0, results: completed(10), streak: 0, coins: 100 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await solve(page, 11)
    const result = page.getByRole('dialog', { name: 'Level 11 done' })
    await expect(result.getByText('in 9 levels')).toBeVisible()
    await expect(result.getByRole('button', { name: 'Open the chest' })).toHaveCount(0)
  })

  test('restarting a board never breaks the streak, leaving it does', async ({ page }) => {
    await seed(page, { version: 5, sound: false, hints: 0, results: completed(1), streak: 4, coins: 0 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await page.getByRole('button', { name: 'Restart', exact: true }).click()
    expect((await stored(page)).streak).toBe(4)
    await page.locator('button[data-magnet="W1"]').click()
    await expect(page.locator('.moves-count')).toHaveText('1')
    await page.getByRole('button', { name: 'Restart', exact: true }).click()
    await expect(page.locator('.moves-count')).toHaveText('0')
    expect((await stored(page)).streak).toBe(4)
    await page.locator('button[data-magnet="W1"]').click()
    await expect(page.locator('.moves-count')).toHaveText('1')
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await page.getByRole('button', { name: 'Leave', exact: true }).click()
    await expect.poll(async () => (await stored(page)).streak).toBe(0)
  })

  test('a long run is not lost on the old limit and keeps the streak', async ({ page }) => {
    const start = levels[1].initial
    const run = { level: 2, positions: start, history: Array.from({ length: 12 }, () => start), won: false }
    await seed(page, { version: 5, sound: false, hints: 0, results: completed(1), streak: 6, coins: 0, run })
    await page.goto('/')
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await page.locator('button[data-magnet="W1"]').click()
    await expect(page.locator('.moves-count')).toHaveText('13')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect((await stored(page)).streak).toBe(6)
  })

  test('pays 5 coins per new star with the result and nothing for the same stars on a replay', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await solve(page, 1)
    await expect(page.getByRole('dialog', { name: 'Level 1 done' })).toBeVisible()
    expect(await stored(page)).toMatchObject({ version: 5, coins: 15, paidStars: { 1: 3 }, doubling: { level: 1, coins: 15 } })
    await page.getByRole('button', { name: 'Replay', exact: true }).click()
    await expect(page.locator('.moves-count')).toHaveText('0')
    expect((await stored(page)).doubling).toBeUndefined()
    await solve(page, 1)
    await expect(page.getByRole('dialog', { name: 'Level 1 done' })).toBeVisible()
    expect(await stored(page)).toMatchObject({ coins: 15 })
    expect((await stored(page)).doubling).toBeUndefined()
  })
})

test.describe('celebration', () => {
  test.use({ locale: 'en-US', reducedMotion: 'no-preference' })

  test('lets the stars pop one by one after a win', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await solve(page, 1)
    const result = page.getByRole('dialog', { name: 'Level 1 done' })
    await expect(result).toBeVisible()
    const delays = await result.locator('.won-trophy-box img').evaluateAll((stars) => stars.map((star) => getComputedStyle(star).animationDelay))
    expect(delays).toEqual(['0.15s', '0.31s', '0.47s'])
  })
})
