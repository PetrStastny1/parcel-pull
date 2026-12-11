import type { Page, Route } from '@playwright/test'
import cs from '../src/i18n/cs.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import { levels } from '../src/levels/index.ts'
import { expect, test } from './fixtures.ts'

declare global {
  interface Window {
    __tableSignals: string[]
  }
}

const progressKey = 'parcel-pull.save'
const levelOneTable = /\/levels\/distances\/1\.json(\?|$)/
const saved = {
  version: 5,
  sound: true,
  hints: 0,
  results: { 1: { moves: 2, stars: 3 } },
  run: { level: 2, positions: { A: 0, B: -1, C: -1 }, history: [levels[1].initial], won: false },
  streak: 0,
  coins: 0,
  chestsOpened: 0,
  paidStars: { 1: 3 },
  owned: [],
  equipped: { parcel: 'parcel-1', board: 'board-1' },
}

async function prepare(page: Page) {
  await page.addInitScript(({ key, progress }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(progress))
    const signals: string[] = []
    window.__tableSignals = signals
    window.__parcelTestPlatform = {
      supportsAd: () => false,
      requestAd: async () => 'unavailable',
      loadingStart: () => { signals.push('loadingStart') },
      loadingStop: () => { signals.push('loadingStop') },
      gameplayStart: () => { signals.push('gameplayStart') },
      gameplayStop: () => { signals.push('gameplayStop') },
      record: () => {},
    }
  }, { key: progressKey, progress: saved })
}

function signals(page: Page) {
  return page.evaluate(() => window.__tableSignals.filter((signal) => signal.startsWith('gameplay')))
}

function loadingSignals(page: Page) {
  return page.evaluate(() => window.__tableSignals.filter((signal) => signal.startsWith('loading')))
}

function stored(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), progressKey)
}

for (const { locale, copy } of [{ locale: 'en-US', copy: en }, { locale: 'cs-CZ', copy: cs }] as const) {
  test.describe(`${locale} distance table`, () => {
    test.use({ locale, reducedMotion: 'reduce' })

    test('shows a localized error without touching progress and loads the board on Retry', async ({ page }) => {
      await prepare(page)
      await page.route(levelOneTable, (route) => route.abort())
      await page.goto('/')
      await page.getByRole('button', { name: copy.levels, exact: true }).click()
      await page.locator('[data-level="1"]').click()

      const failure = page.getByRole('dialog', { name: copy.levelLoadFailed })
      await expect(failure).toBeVisible()
      await expect(failure.getByRole('alert')).toHaveText(copy.levelLoadFailedDetail)
      await expect(failure.getByRole('button', { name: copy.retry, exact: true })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(failure).toBeVisible()
      expect(await stored(page)).toEqual(saved)
      expect(await signals(page)).toEqual([])
      expect(await loadingSignals(page)).toEqual(['loadingStart'])

      await expect(failure.getByRole('button', { name: copy.home, exact: true })).toBeVisible()

      let release: () => void = () => {}
      const held = new Promise<void>((resolve) => { release = resolve })
      await page.unroute(levelOneTable)
      await page.route(levelOneTable, async (route: Route) => {
        await held
        await route.continue()
      })
      await failure.getByRole('button', { name: copy.retry, exact: true }).click()
      const loading = page.getByRole('dialog', { name: copy.levelLoading })
      await expect(loading).toBeVisible()
      await expect(loading.getByRole('button')).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(loading).toBeVisible()
      expect(await signals(page)).toEqual([])
      expect(await stored(page)).toEqual(saved)

      release()
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(page.getByText(copy.level.replace('{count}', '1'), { exact: true })).toBeVisible()
      await expect.poll(() => signals(page)).toEqual(['gameplayStart'])
      expect(await page.evaluate(() => window.__tableSignals)).toEqual(['loadingStart', 'loadingStop', 'gameplayStart'])
      expect((await stored(page)).run).toEqual({
        level: 1, positions: levels[0].initial, history: [], won: false,
      })
      await page.locator('.game button[data-magnet="W1A"]').click()
      await expect(page.locator('.moves-count')).toHaveText('1')

      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: copy.levels, exact: true }).click()
      await page.locator('[data-level="2"]').click()
      await expect(page.locator('.level-label')).toHaveText(copy.level.replace('{count}', '2'))
      expect(await loadingSignals(page)).toEqual(['loadingStart', 'loadingStop'])
    })

    test('times out again on Retry while the table still stalls and loads the board once it arrives', async ({ page }) => {
      await prepare(page)
      await page.clock.install()
      let release: () => void = () => {}
      const held = new Promise<void>((resolve) => { release = resolve })
      await page.route(levelOneTable, async (route: Route) => {
        await held
        await route.continue()
      })
      await page.goto('/')
      await page.getByRole('button', { name: copy.levels, exact: true }).click()
      await page.locator('[data-level="1"]').click()

      const loading = page.getByRole('dialog', { name: copy.levelLoading })
      const failure = page.getByRole('dialog', { name: copy.levelLoadFailed })
      await expect(loading).toBeVisible()
      await page.clock.fastForward(10_000)
      await expect(failure).toBeVisible()

      await failure.getByRole('button', { name: copy.retry, exact: true }).click()
      await expect(loading).toBeVisible()
      await page.clock.fastForward(10_000)
      await expect(failure).toBeVisible()
      await expect(failure.getByRole('alert')).toHaveText(copy.levelLoadFailedDetail)
      expect(await stored(page)).toEqual(saved)
      expect(await signals(page)).toEqual([])

      await expect(failure.getByRole('button', { name: copy.home, exact: true })).toBeVisible()

      release()
      await failure.getByRole('button', { name: copy.retry, exact: true }).click()
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(page.getByText(copy.level.replace('{count}', '1'), { exact: true })).toBeVisible()
      await expect.poll(() => signals(page)).toEqual(['gameplayStart'])
      expect((await stored(page)).run).toEqual({
        level: 1, positions: levels[0].initial, history: [], won: false,
      })
    })

    test('gives up on a stalled table after 10 s, ignores its late result and loads the board on Retry', async ({ page }) => {
      await prepare(page)
      await page.clock.install()
      let release: () => void = () => {}
      const held = new Promise<void>((resolve) => { release = resolve })
      await page.route(levelOneTable, async (route: Route) => {
        await held
        await route.continue()
      })
      await page.goto('/')
      await page.getByRole('button', { name: copy.levels, exact: true }).click()
      const requested = page.waitForRequest(levelOneTable)
      await page.locator('[data-level="1"]').click()
      const tableURL = (await requested).url()

      const loading = page.getByRole('dialog', { name: copy.levelLoading })
      await expect(loading).toBeVisible()
      await expect(loading.locator('.dialog-details, .dialog-actions')).toHaveCount(0)
      await page.clock.fastForward(9_000)
      await expect(loading).toBeVisible()
      await page.clock.fastForward(1_000)
      const failure = page.getByRole('dialog', { name: copy.levelLoadFailed })
      await expect(failure).toBeVisible()
      await expect(failure.getByRole('alert')).toHaveText(copy.levelLoadFailedDetail)
      await expect(failure.getByRole('button', { name: copy.retry, exact: true })).toBeFocused()
      await expect(failure.getByRole('button', { name: copy.home, exact: true })).toBeVisible()

      release()
      // Importing the same module settles only after the stalled attempt has seen its late table.
      await page.evaluate(async (url) => {
        await import(url)
        await new Promise((resolve) => setTimeout(resolve, 50))
      }, tableURL)
      await expect(failure).toBeVisible()
      await expect(page.getByText(copy.level.replace('{count}', '1'), { exact: true })).toBeHidden()
      expect(await stored(page)).toEqual(saved)
      expect(await signals(page)).toEqual([])

      await failure.getByRole('button', { name: copy.retry, exact: true }).click()
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(page.getByText(copy.level.replace('{count}', '1'), { exact: true })).toBeVisible()
      await expect.poll(() => signals(page)).toEqual(['gameplayStart'])
      expect((await stored(page)).run).toEqual({
        level: 1, positions: levels[0].initial, history: [], won: false,
      })
    })
  })
}

test.describe('pictures', () => {
  test.use({ locale: 'en-US' })

  test('starts the level without a picture that stalls for 10 s', async ({ page }) => {
    await prepare(page)
    await page.addInitScript(() => {
      const decode = HTMLImageElement.prototype.decode
      HTMLImageElement.prototype.decode = function () {
        return this.src.includes('/wall.webp') ? new Promise(() => {}) : decode.call(this)
      }
    })
    await page.clock.install()
    await page.goto('/')
    await page.getByRole('button', { name: en.levels, exact: true }).click()
    await page.locator('[data-level="1"]').click()
    const loading = page.getByRole('dialog', { name: en.levelLoading })
    await expect(loading).toBeVisible()
    await page.clock.fastForward(10_000)
    await expect(page.getByRole('dialog')).toBeHidden()
    await page.locator('.game button[data-magnet="W1A"]').click()
    await expect(page.locator('.moves-count')).toHaveText('1')
  })
})
