import type { Page } from '@playwright/test'
import cs from '../src/i18n/cs.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import type { AdOutcome } from '../src/platform/contract.ts'
import { levels } from '../src/levels/index.ts'
import { expect, test } from './fixtures.ts'

const progressKey = 'parcel-pull.save'
// Seeds go to the previous build's key, so every seeded test also covers the one-time import.
const importedKey = 'parcel-pull.profile'
const completed = (count: number) => Object.fromEntries(levels.slice(0, count).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
const profile = (extra: object = {}) => ({ version: 4, sound: false, music: false, hints: 0, results: {}, streak: 0, coins: 0, ...extra })
// Prague is an hour ahead of UTC in December, so these instants fall on the named local days.
const at = (local: string) => new Date(`${local}+01:00`)

test.use({ dailyReward: true, locale: 'en-US', timezoneId: 'Europe/Prague', reducedMotion: 'reduce' })

async function seed(page: Page, saved: object) {
  await page.addInitScript(({ key, saved }) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem(key, JSON.stringify(saved))
  }, { key: importedKey, saved })
}

function stored(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), progressKey)
}

function coins(page: Page) {
  return page.locator('.title-pills .coins-pill')
}

function daily(page: Page) {
  return page.getByRole('dialog', { name: en.dailyReward })
}

function tile(page: Page, day: number) {
  return page.locator('.daily-day').nth(day - 1)
}

async function expectRow(page: Page, today: number) {
  for (let day = 1; day <= 7; day++) {
    const state = day < today ? 'claimed' : day === today ? 'today' : 'upcoming'
    await expect(tile(page, day)).toHaveAttribute('data-state', state)
    await expect(tile(page, day).locator('.icon')).toHaveCount(state === 'claimed' ? 1 : 0)
  }
  await expect(page.locator('.daily-day[aria-current="date"]')).toHaveCount(1)
}

test('a clean profile goes straight into the game without the window on its first day and gets day 1 on a later day', async ({ page }) => {
  await page.clock.install({ time: at('2026-12-07T10:00:00') })
  await page.goto('/')
  await expect(page.locator('.game .board')).toBeVisible()
  await expect(page.locator('.title-screen')).toBeHidden()
  await expect(daily(page)).toHaveCount(0)
  expect(await stored(page)).toMatchObject({ firstVisit: '2026-12-07', coins: 0, run: { level: 1 } })
  expect((await stored(page)).daily).toBeUndefined()
  await page.getByRole('button', { name: en.home, exact: true }).click()
  await expect(daily(page)).toHaveCount(0)

  await page.clock.setFixedTime(at('2026-12-07T23:59:00'))
  await page.reload()
  await expect(page.getByRole('button', { name: en.continue }).or(page.getByRole('button', { name: en.play }))).toBeVisible()
  await expect(daily(page)).toHaveCount(0)

  await page.clock.setFixedTime(at('2026-12-08T08:00:00'))
  await page.reload()
  await expect(daily(page)).toBeVisible()
  await expectRow(page, 1)
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(coins(page)).toHaveText('10')
  expect(await stored(page)).toMatchObject({ firstVisit: '2026-12-07', daily: { date: '2026-12-08', day: 1 } })
})

test('a returning player without a claim gets day 1, paid once and not again on reopening the game that day', async ({ page }) => {
  await seed(page, profile())
  await page.clock.install({ time: at('2026-12-07T10:00:00') })
  await page.goto('/')
  await expect(daily(page)).toBeVisible()
  await expect(page.locator('.daily-amount')).toHaveText(['10', '15', '20', '25', '30', '40', '100'])
  await expect(tile(page, 7).locator('.daily-chest')).toHaveCount(1)
  await expectRow(page, 1)
  await expect(tile(page, 1)).toHaveAccessibleName('Day 1: 10 coins')
  await expect(page.getByRole('button', { name: /^Double to/ })).toHaveCount(0)
  await expect(page.locator('.game-dialog .dialog-close')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(daily(page)).toBeVisible()

  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(daily(page)).toBeHidden()
  await expect(coins(page)).toHaveText('10')
  await expect(page.getByRole('button', { name: en.continue }).or(page.getByRole('button', { name: en.play }))).toBeFocused()
  expect(await stored(page)).toMatchObject({ coins: 10, daily: { date: '2026-12-07', day: 1 } })

  await page.clock.setFixedTime(at('2026-12-07T23:59:00'))
  await page.reload()
  await expect(coins(page)).toHaveText('10')
  await expect(page.getByRole('button', { name: en.play, exact: true })).toBeFocused()
  await expect(daily(page)).toHaveCount(0)
})

test('after midnight the next visit offers the next day, with yesterday checked', async ({ page }) => {
  await seed(page, profile())
  await page.clock.install({ time: at('2026-12-07T23:59:30') })
  await page.goto('/')
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(coins(page)).toHaveText('10')

  await page.clock.setFixedTime(at('2026-12-08T00:00:30'))
  await page.reload()
  await expect(daily(page)).toBeVisible()
  await expectRow(page, 2)
  await expect(tile(page, 1)).toHaveAccessibleName('Day 1: 10 coins, claimed')
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(coins(page)).toHaveText('25')
  expect((await stored(page)).daily).toEqual({ date: '2026-12-08', day: 2 })
})

test('a game left open past midnight offers the new day on the way back to the title', async ({ page }) => {
  await seed(page, profile({ daily: { date: '2026-12-07', day: 3 }, coins: 45 }))
  await page.clock.install({ time: at('2026-12-07T23:58:00') })
  await page.goto('/')
  await expect(daily(page)).toHaveCount(0)
  await page.getByRole('button', { name: en.play, exact: true }).click()
  await expect(page.locator('.level-label')).toHaveText('Level 1')
  await page.clock.setFixedTime(at('2026-12-08T00:01:00'))
  await page.getByRole('button', { name: en.home, exact: true }).click()
  await expect(daily(page)).toBeVisible()
  await expectRow(page, 4)
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(coins(page)).toHaveText('70')
})

test('a window opened before midnight pays the day it shows, and the next visit offers the new day', async ({ page }) => {
  await seed(page, profile({ daily: { date: '2026-12-06', day: 2 }, coins: 25 }))
  await page.clock.install({ time: at('2026-12-07T23:59:50') })
  await page.goto('/')
  await expectRow(page, 3)
  await page.clock.setFixedTime(at('2026-12-08T00:00:20'))
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(coins(page)).toHaveText('45')
  expect((await stored(page)).daily).toEqual({ date: '2026-12-07', day: 3 })
  await page.reload()
  await expectRow(page, 4)
})

test('a missed day starts the row again, and the day after day 6 pays the chest', async ({ page }) => {
  await seed(page, profile({ daily: { date: '2026-12-05', day: 5 }, coins: 5 }))
  await page.clock.install({ time: at('2026-12-07T09:00:00') })
  await page.goto('/')
  await expectRow(page, 1)
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(coins(page)).toHaveText('15')

  await page.evaluate((key) => {
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key) ?? '{}'), daily: { date: '2026-12-06', day: 6 } }))
  }, progressKey)
  await page.reload()
  await expectRow(page, 7)
  await expect(tile(page, 7)).toHaveAccessibleName('Day 7: chest with 100 coins')
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(coins(page)).toHaveText('115')
  expect((await stored(page)).daily).toEqual({ date: '2026-12-07', day: 7 })
})

test('Claim flies coins into the Coins counter when motion is allowed', async ({ page }) => {
  await seed(page, profile())
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(page.locator('.coin-flight').first()).toBeAttached()
  await expect(page.locator('.coin-flight')).toHaveCount(0)
  await expect(coins(page)).toHaveText('10')
})

test('no window opens when the progress cannot be saved', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError') } })
  })
  await page.goto('/')
  await expect(page.getByRole('button', { name: en.play, exact: true })).toBeVisible()
  await expect(daily(page)).toHaveCount(0)
})

test('the Czech window names the reward and its actions', async ({ page }) => {
  await seed(page, profile())
  await page.addInitScript(() => localStorage.setItem('parcel-pull.progress.language', 'cs'))
  await page.goto('/')
  await expect(page.getByRole('dialog', { name: cs.dailyReward })).toBeVisible()
  await expect(tile(page, 1)).toHaveAccessibleName('Den 1: 10 mincí')
  await expect(tile(page, 7)).toHaveAccessibleName('Den 7: truhla se 100 mincemi')
  await expect(page.getByRole('button', { name: /^Vyzvednout/ })).toBeVisible()
})

async function installPortal(page: Page, outcome: AdOutcome, portalStore = false) {
  await page.addInitScript(({ outcome, portalStore }) => {
    const saves = new Map<string, string>()
    let adRequests = 0
    Object.assign(window, { portalSaves: saves, adRequests: () => adRequests })
    window.__parcelTestPlatform = {
      supportsAd: (kind) => kind === 'rewarded',
      requestAd: async () => {
        adRequests++
        return outcome
      },
      loadingStart: () => undefined,
      loadingStop: () => undefined,
      gameplayStart: () => undefined,
      gameplayStop: () => undefined,
      record: () => undefined,
      store: portalStore
        ? {
          getItem: (key) => saves.get(key) ?? null,
          setItem: (key, value) => { saves.set(key, value) },
          removeItem: (key) => { saves.delete(key) },
        }
        : undefined,
    }
  }, { outcome, portalStore })
}

test('Double (ad) pays twice the day after a finished ad', async ({ page }) => {
  await seed(page, profile())
  await installPortal(page, 'completed')
  await page.goto('/')
  await page.getByRole('button', { name: /^Double to/ }).click()
  await expect(daily(page)).toBeHidden()
  await expect(coins(page)).toHaveText('20')
})

test('an unfinished ad keeps the window with a notice and the plain reward', async ({ page }) => {
  await seed(page, profile())
  await installPortal(page, 'cancelled')
  await page.goto('/')
  await page.getByRole('button', { name: /^Double to/ }).click()
  await expect(page.locator('.toast')).toHaveText(en.videoUnavailable)
  await expect(page.getByRole('button', { name: /^Double to/ })).toHaveCount(0)
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(coins(page)).toHaveText('10')
})

test('an unfinished ad in a browser without popovers also returns to the window with the notice', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')
    Reflect.deleteProperty(HTMLElement.prototype, 'popover')
  })
  await seed(page, profile())
  await installPortal(page, 'cancelled')
  await page.goto('/')
  await page.getByRole('button', { name: /^Double to/ }).click()
  await expect(daily(page).getByText(en.videoUnavailable)).toBeVisible()
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(coins(page)).toHaveText('10')
})

test('Double (ad) skips the ad when another tab already claimed the day', async ({ page }) => {
  await seed(page, profile())
  await installPortal(page, 'completed')
  await page.goto('/')
  await expect(daily(page)).toBeVisible()
  await page.evaluate((key) => {
    const now = new Date()
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const value = JSON.stringify({ version: 5, sound: false, hints: 0, results: {}, streak: 0, coins: 10, daily: { date, day: 1 } })
    localStorage.setItem(key, value)
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: value }))
  }, progressKey)
  await page.getByRole('button', { name: /^Double to/ }).click()
  await expect(daily(page)).toBeHidden()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(coins(page)).toHaveText('10')
  expect(await page.evaluate(() => (window as unknown as { adRequests: () => number }).adRequests())).toBe(0)
})

test('a portal save module takes over the local progress once and keeps the daily claim', async ({ page }) => {
  await seed(page, profile({ results: completed(3), coins: 40 }))
  await installPortal(page, 'cancelled', true)
  await page.goto('/')
  await expect(daily(page)).toBeVisible()
  await page.getByRole('button', { name: /^Claim/ }).click()
  await expect(coins(page)).toHaveText('50')
  const saves = await page.evaluate(({ key, imported }) => ({
    portal: JSON.parse((window as unknown as { portalSaves: Map<string, string> }).portalSaves.get(key) ?? 'null'),
    local: JSON.parse(localStorage.getItem(imported) ?? 'null'),
  }), { key: progressKey, imported: importedKey })
  expect(saves.portal).toMatchObject({ coins: 50, daily: { day: 1 } })
  expect(Object.keys(saves.portal.results)).toHaveLength(3)
  expect(saves.local.coins).toBe(40)
})

test.describe('coins buy a hint', () => {
  test.use({ dailyReward: false })

  test('a hint for 20 coins shows the next move and takes the coins', async ({ page }) => {
    await seed(page, profile({ results: completed(4), coins: 25 }))
    await page.goto('/')
    await page.getByRole('button', { name: en.continue, exact: true }).click()
    await expect(page.locator('.level-label')).toHaveText('Level 5')
    await page.locator('.act-hint').click()
    const dialog = page.getByRole('dialog', { name: en.hint })
    await expect(dialog.getByText(en.hintDetail)).toBeVisible()
    await dialog.getByRole('button', { name: 'Show for 20' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.locator('.hint-magnet')).toHaveCount(1)
    await expect.poll(async () => (await stored(page)).coins).toBe(5)
    await expect(page.locator('.act-hint')).toBeDisabled()
  })

  test('without free hints, videos or 20 coins the hint stays unavailable', async ({ page }) => {
    await seed(page, profile({ results: completed(4), coins: 19 }))
    await page.goto('/')
    await page.getByRole('button', { name: en.continue, exact: true }).click()
    await expect(page.locator('.level-label')).toHaveText('Level 5')
    await expect(page.locator('.act-hint')).toBeDisabled()
  })

  test('with a free hint the window offers the free hint and no coin hint', async ({ page }) => {
    await seed(page, profile({ results: completed(4), coins: 10, hints: 1 }))
    await page.goto('/')
    await page.getByRole('button', { name: en.continue, exact: true }).click()
    await page.locator('.act-hint').click()
    const dialog = page.getByRole('dialog', { name: en.hint })
    await expect(dialog.getByRole('button', { name: /^Use a hint/ })).toBeFocused()
    await expect(dialog.getByRole('button', { name: /^Show for/ })).toHaveCount(0)
  })
})

for (const viewport of [{ width: 390, height: 844 }, { width: 1366, height: 768 }, { width: 568, height: 320 }]) {
  test(`the window fits ${viewport.width}×${viewport.height} without scrolling`, async ({ page }) => {
    await seed(page, profile())
    await page.setViewportSize(viewport)
    await page.goto('/')
    await expect(daily(page)).toBeVisible()
    const dialog = page.locator('.game-dialog')
    expect(await dialog.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(true)
    await expect(page.getByRole('button', { name: /^Claim/ })).toBeInViewport({ ratio: 1 })
  })
}
