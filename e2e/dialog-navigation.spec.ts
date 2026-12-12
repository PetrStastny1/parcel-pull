import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { levels } from '../src/levels/index.ts'
import { shortestRoute } from '../tools/solver/solve.ts'
import { expect, test } from './fixtures.ts'
import { seed } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce', hasTouch: true })

const english = {
  close: 'Close', home: 'Home', menu: 'Menu', settings: 'Settings', pause: 'Pause', leave: 'Leave', stay: 'Stay', leaveLevel: 'Leave the level?',
  back: 'Back', levels: 'Levels', play: 'Play', continue: 'Continue', undo: 'Undo', next: 'Next level',
  won: 'Level 2 done', summary: 'All 100 levels', moves: 'Moves', openChest: 'Open the chest',
  completed: 'Completed levels', stars: 'Earned stars',
}
const czech: typeof english = {
  close: 'Zavřít', home: 'Domů', menu: 'Menu', settings: 'Nastavení', pause: 'Pauza', leave: 'Opustit', stay: 'Zůstat', leaveLevel: 'Opustit úroveň?',
  back: 'Zpět', levels: 'Úrovně', play: 'Hrát', continue: 'Pokračovat', undo: 'Zpět o tah', next: 'Další úroveň',
  won: 'Úroveň 2 hotová', summary: 'Všech 100 úrovní', moves: 'Tahů', openChest: 'Otevřít truhlu',
  completed: 'Dokončené úrovně', stars: 'Získané hvězdy',
}

type Dismissal = 'close' | 'escape' | 'backdrop' | 'menu'

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

function dialogButton(page: Page, name: string) {
  return page.getByRole('dialog').getByRole('button', { name, exact: true })
}

function magnet(page: Page, id: string) {
  return page.locator(`.game [data-magnet="${id}"]`)
}

async function checkDialog(page: Page, labels: typeof english, name: string, exit?: string) {
  const dialog = page.getByRole('dialog', { name })
  const close = dialog.locator('.dialog-close')
  await expect(close).toHaveAccessibleName(labels.close)
  await expect(close).toBeInViewport({ ratio: 1 })
  if (exit) await expect(dialog.getByRole('button', { name: exit, exact: true })).toBeInViewport({ ratio: 1 })
  const bounds = await dialog.boundingBox()
  const target = await close.boundingBox()
  if (!bounds || !target) throw new Error('Dialog and close button must be visible')
  expect(target.width).toBeGreaterThanOrEqual(44)
  expect(target.height).toBeGreaterThanOrEqual(44)
  expect(target.x + target.width).toBeGreaterThanOrEqual(bounds.x + bounds.width - 26)
  expect(target.y).toBeLessThanOrEqual(bounds.y + 26)
}

async function checkProgress(page: Page, labels: typeof english, stars: number) {
  const title = page.getByRole('region', { name: 'Parcel Pull' })
  await expect(title.getByRole('group', { name: new RegExp(`^${labels.stars}: ${stars} `) })).toBeVisible()
}

async function dismiss(page: Page, labels: typeof english, method: Dismissal) {
  if (method === 'escape') {
    await page.keyboard.press('Escape')
  } else if (method === 'backdrop') {
    await page.touchscreen.tap(2, 2)
  } else {
    await button(page, labels[method]).click()
  }
}

async function trackAds(page: Page) {
  await page.addInitScript(() => {
    window.__parcelTestPlatform = {
      supportsAd: (kind) => kind === 'interstitial',
      async requestAd() {
        const requests = Number(sessionStorage.getItem('test-ad-requests'))
        sessionStorage.setItem('test-ad-requests', String(requests + 1))
        return 'completed'
      },
      loadingStart() {},
      loadingStop() {},
      gameplayStart() {},
      gameplayStop() {},
      record() {},
    }
  })
}

function adRequests(page: Page) {
  return page.evaluate(() => Number(sessionStorage.getItem('test-ad-requests')))
}

const cases = [
  { locale: 'en-US', labels: english, viewport: { width: 320, height: 480 }, method: 'close' },
  { locale: 'en-US', labels: english, viewport: { width: 568, height: 320 }, method: 'escape' },
  { locale: 'cs-CZ', labels: czech, viewport: { width: 320, height: 480 }, method: 'backdrop' },
  { locale: 'cs-CZ', labels: czech, viewport: { width: 568, height: 320 }, method: 'menu' },
] as const

for (const { locale, labels, viewport, method } of cases) {
  test.describe(`${locale} ${viewport.width}×${viewport.height}`, () => {
    test.use({ locale, viewport })

    test('keeps navigation accessible on all five dialogs and closes results without ads', async ({ page }) => {
      await trackAds(page)
      await seed(page, {})
      await page.goto('/')
      await checkProgress(page, labels, 0)
      await expect(button(page, labels.play)).toBeFocused()

      await button(page, labels.play).click()
      await magnet(page, 'W1A').click()
      await dialogButton(page, labels.levels).click()
      await page.locator('[data-level="2"]').click()
      await magnet(page, 'W1').click()
      await expect(page.locator('.moves-count')).toHaveText('1')
      await button(page, labels.pause).click()
      await checkDialog(page, labels, labels.pause, labels.home)
      await dialogButton(page, labels.settings).click()
      await checkDialog(page, labels, labels.settings)
      const settings = page.getByRole('dialog', { name: labels.settings })
      const settingsBounds = await settings.boundingBox()
      if (!settingsBounds) throw new Error('Settings must be visible')
      await page.mouse.click(settingsBounds.x + 8, settingsBounds.y + 8)
      await expect(settings).toBeVisible()
      await page.mouse.move(settingsBounds.x + 8, settingsBounds.y + 8)
      await page.mouse.down()
      await page.mouse.move(2, 2)
      await page.mouse.up()
      await expect(settings).toBeVisible()
      await dismiss(page, labels, 'escape')
      await expect(dialogButton(page, labels.settings)).toBeFocused()

      // The level picker is a screen of its own: one world of twenty, the way back is the arrow or Escape.
      await button(page, labels.levels).click()
      await expect(page.getByRole('region', { name: labels.levels })).toBeVisible()
      await expect(page.locator('[data-level]')).toHaveCount(20)
      await page.getByRole('tab', { name: /81–100/ }).click()
      await expect(page.locator('[data-level]')).toHaveCount(20)
      await expect(page.locator('[data-level="100"]')).toBeInViewport({ ratio: 1 })
      await dismiss(page, labels, 'escape')
      await expect(button(page, labels.levels)).toBeFocused()
      await button(page, labels.levels).click()
      await button(page, labels.back).click()
      await expect(button(page, labels.levels)).toBeFocused()
      // Both ways back land on the pause window the picker was opened from.
      await expect(page.getByRole('dialog', { name: labels.pause })).toBeVisible()
      await dialogButton(page, labels.continue).click()
      await expect(page.getByRole('dialog')).toBeHidden()

      // Menu from a board in play asks first; staying keeps the move, leaving starts the board over.
      await button(page, labels.pause).click()
      await dialogButton(page, labels.home).click()
      await expect(page.getByRole('dialog', { name: labels.leaveLevel })).toBeVisible()
      await expect(dialogButton(page, labels.stay)).toBeFocused()
      await dialogButton(page, labels.stay).click()
      await expect(page.getByRole('dialog', { name: labels.pause })).toBeVisible()
      await dialogButton(page, labels.home).click()
      await dialogButton(page, labels.leave).click()
      await expect(button(page, labels.continue)).toBeFocused()
      await button(page, labels.continue).click()
      await expect(page.locator('.moves-count')).toHaveText('0')
      for (const id of ['W1', 'S1A', 'S1A']) await magnet(page, id).click()
      await checkDialog(page, labels, labels.won)
      await dismiss(page, labels, method === 'menu' ? 'close' : method)
      await expect(button(page, labels.continue)).toBeFocused()
      expect(await adRequests(page)).toBe(0)

      await checkProgress(page, labels, 6)

      const finalLevel = levels[levels.length - 1]
      const route = shortestRoute(finalLevel)
      if (!route) throw new Error('Expected a solution for the final level')
      const results = Object.fromEntries(levels.slice(0, -1).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
      await page.evaluate((results) => {
        localStorage.setItem('parcel-pull.save', JSON.stringify({ version: 5, sound: true, hints: 0, results, streak: 0, coins: 0 }))
      }, results)
      await page.reload()
      await button(page, labels.continue).click()
      for (const move of route.moves) await magnet(page, move.magnet.id).click()
      // The last level is a tenth one: its chest comes before the end of the campaign.
      await dialogButton(page, labels.openChest).click()
      await dialogButton(page, labels.continue).click()
      await checkDialog(page, labels, labels.summary)
      await dismiss(page, labels, method === 'menu' ? 'close' : method)
      await expect(button(page, labels.continue)).toBeFocused()
      expect(await adRequests(page)).toBe(0)

      await checkProgress(page, labels, 300)
      await button(page, labels.continue).click()
      await button(page, labels.back).click()
      await expect(button(page, labels.continue)).toBeFocused()

      await button(page, labels.levels).click()
      await page.getByRole('tab', { name: /1–20/ }).click()
      await page.locator('[data-level="1"]').click()
      await magnet(page, 'W1A').click()
      await button(page, labels.next).click()
      await expect(page.getByRole('dialog')).toBeHidden()
      expect(await adRequests(page)).toBe(1)
    })
  })
}

test('returns from settings to the same board and leaves it with storage denied', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage denied', 'SecurityError') },
    })
  })
  await page.goto('/')
  await expect(page.getByText(en.progressUnavailable)).toBeVisible()
  await button(page, 'Play').click()
  await magnet(page, 'W1A').click()
  await dialogButton(page, 'Levels').click()
  await page.locator('[data-level="2"]').click()
  await magnet(page, 'W1').click()
  await expect(page.locator('.moves-count')).toHaveText('1')
  await button(page, 'Pause').click()
  await dialogButton(page, 'Settings').click()
  await dialogButton(page, 'Close').click()
  await dialogButton(page, 'Home').click()
  await dialogButton(page, 'Stay').click()
  await expect(page.getByRole('dialog', { name: 'Pause' })).toBeVisible()
  await dialogButton(page, 'Continue').click()
  await expect(page.locator('.moves-count')).toHaveText('1')
  await button(page, 'Home').click()
  await dialogButton(page, 'Leave').click()
  await button(page, 'Continue').click()
  await expect(page.locator('.moves-count')).toHaveText('0')
})
