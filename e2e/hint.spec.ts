import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { levels } from '../src/levels/index.ts'
import { expect, test } from './fixtures.ts'
import { adRequests, finishAd, installPortal } from './portal.ts'
import { blockingRoute, hintedMagnet } from './routes.ts'
import { completed, seed, stored } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const level = levels[6]
const hint = (page: Page) => page.locator('.act-hint')
const coinHint = (page: Page) => page.getByRole('button', { name: 'Show for 20' })
const marked = (page: Page) => page.locator('.hint-magnet')

async function openLevel(page: Page, saved: object) {
  await installPortal(page)
  await seed(page, { results: completed(level.id - 1), ...saved })
  await page.goto('/')
  await page.getByRole('button', { name: en.continue, exact: true }).click()
  await expect(page.locator('.level-label')).toHaveText(`Level ${level.id}`)
}

test('coins pay for a hint', async ({ page }) => {
  await openLevel(page, { coins: 25 })
  await hint(page).click()
  await coinHint(page).click()
  await expect(marked(page)).toHaveAttribute('data-magnet', hintedMagnet(level).id)
  expect(await stored(page)).toMatchObject({ coins: 5 })
  await expect(page.locator('.purse-count')).toHaveText('5')
  expect(await adRequests(page)).toEqual([])
})

test('a finished video pays for a hint when the coins do not', async ({ page }) => {
  await openLevel(page, { coins: 19 })
  await hint(page).click()
  await expect(coinHint(page)).toHaveCount(0)
  await page.getByRole('dialog').getByRole('button', { name: en.hintForVideo }).click()
  await finishAd(page, 'completed')
  await expect(marked(page)).toHaveAttribute('data-magnet', hintedMagnet(level).id)
  expect(await stored(page)).toMatchObject({ coins: 19 })
})

test('a dead end shakes Undo instead of opening a window and charges nothing', async ({ page }) => {
  await openLevel(page, { coins: 25, hints: 1 })
  const route = blockingRoute(level)
  for (const { id } of route) await page.locator(`.game [data-magnet="${id}"]`).click()
  await expect(page.locator('.moves-count')).toHaveText(String(route.length))
  await expect(page.locator('.act-undo')).toHaveAttribute('data-suggested', '')
  await hint(page).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await stored(page)).toMatchObject({ coins: 25, hints: 1 })
  expect(await adRequests(page)).toEqual([])
  await page.locator('.act-undo').click()
  await expect(page.locator('.moves-count')).toHaveText(String(route.length - 1))
  await expect(marked(page)).toHaveCount(0)
  await expect(page.locator('.act-undo')).not.toHaveAttribute('data-suggested', '')
})

for (const browser of ['with', 'without'] as const) {
  test(`an unfinished video returns to the hint window and says so in a browser ${browser} popovers`, async ({ page }) => {
    if (browser === 'without') {
      await page.addInitScript(() => {
        Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')
        Reflect.deleteProperty(HTMLElement.prototype, 'popover')
      })
    }
    await openLevel(page, { coins: 25 })
    await hint(page).click()
    await page.getByRole('dialog').getByRole('button', { name: en.hintForVideo }).click()
    await finishAd(page, 'cancelled')
    const message = page.getByRole('status').filter({ hasText: en.videoUnavailable })
    await expect(message).toBeVisible()
    await expect(coinHint(page)).toBeVisible()
    await coinHint(page).click()
    await expect(marked(page)).toHaveCount(1)
  })
}

test('turning the screen keeps the paid hint and the focused magnet and reads nothing again', async ({ page }) => {
  await page.clock.install()
  await openLevel(page, { coins: 25 })
  await page.clock.pauseAt(Date.now() + 3_600_000)
  await hint(page).click()
  await coinHint(page).click()
  const { id } = hintedMagnet(level)
  const focused = level.magnets.at(-1)!.id
  const status = page.locator('#app .sr-only[role="status"]')
  // The hint is announced in the same step that marks its magnet, once its payment is saved.
  await expect(marked(page)).toHaveCount(1)
  const announced = await status.textContent()
  await page.locator(`.game [data-magnet="${focused}"]`).focus()

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.game .board')).toHaveAttribute('data-flipped', 'true')
  await expect(marked(page)).toHaveAttribute('data-magnet', id)
  await expect(marked(page)).toHaveAttribute('aria-description', en.hintedMagnet)
  await expect(page.locator(`.game [data-magnet="${focused}"]`)).toBeFocused()
  expect(await status.textContent()).toBe(announced)

  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.game .board')).toHaveAttribute('data-flipped', 'false')
  await expect(page.locator(`.game [data-magnet="${focused}"]`)).toBeFocused()
  await expect(marked(page)).toHaveAttribute('data-magnet', id)

  await page.clock.runFor(60_000)
  await expect(marked(page)).toHaveAttribute('data-magnet', id)
})
