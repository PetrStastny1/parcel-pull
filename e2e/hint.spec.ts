import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { levels } from '../src/levels/index.ts'
import { expect, test } from './fixtures.ts'
import { adRequests, finishAd, installPortal } from './portal.ts'
import { blockingRoute, hintedMagnet } from './routes.ts'
import { completed, seed, stored } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const level = levels[6]
const hint = (page: Page) => page.getByRole('button', { name: en.hint, exact: true })
const coinHint = (page: Page) => page.getByRole('button', { name: 'Hint for 20 coins' })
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
  expect(await adRequests(page)).toEqual([])
})

test('a finished video pays for a hint when the coins do not', async ({ page }) => {
  await openLevel(page, { coins: 19 })
  await hint(page).click()
  await expect(coinHint(page)).toBeDisabled()
  await page.getByRole('button', { name: en.watchAd }).click()
  await finishAd(page, 'completed')
  await expect(marked(page)).toHaveAttribute('data-magnet', hintedMagnet(level).id)
  expect(await stored(page)).toMatchObject({ coins: 19 })
})

test('a dead end offers Undo instead of a hint and charges nothing', async ({ page }) => {
  await openLevel(page, { coins: 25, hints: 1 })
  const route = blockingRoute(level)
  for (const { id } of route) await page.locator(`[data-magnet="${id}"]`).click()
  await expect(page.locator('.moves-count')).toHaveText(String(route.length))
  await hint(page).click()
  const dialog = page.getByRole('dialog', { name: en.hint })
  await expect(dialog.getByText(en.deadEnd)).toBeVisible()
  await expect(dialog.locator('.dialog-actions').getByRole('button')).toHaveText([en.undo, en.resume])
  const undo = dialog.getByRole('button', { name: en.undo, exact: true })
  await expect(undo).toBeFocused()
  await undo.click()
  await expect(dialog).toBeHidden()
  await expect(page.locator('.moves-count')).toHaveText(String(route.length - 1))
  await expect(marked(page)).toHaveCount(0)
  expect(await stored(page)).toMatchObject({ coins: 25, hints: 1 })
  expect(await adRequests(page)).toEqual([])
})
