import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'
import { adRequests, finishAd, installPortal } from './portal.ts'
import { completed, seed, stored } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const double = (page: Page) => page.getByRole('button', { name: 'Double: +15 coins' })
const result = (page: Page) => page.getByRole('dialog', { name: 'Level 1 complete' })

async function winLevelOne(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: en.play, exact: true }).click()
  await page.locator('[data-magnet="W1A"]').click()
  await expect(result(page)).toBeVisible()
}

test('a finished video doubles the coins of the win once', async ({ page }) => {
  await installPortal(page)
  await winLevelOne(page)
  await expect(page.getByRole('button', { name: en.next })).toHaveClass(/primary/)
  await expect(double(page)).not.toHaveClass(/primary/)
  await expect(double(page).locator('.video-icon')).toHaveCount(1)
  await double(page).click()
  await expect(page.getByRole('dialog', { name: en.adWaiting })).toBeVisible()
  expect(await stored(page)).toMatchObject({ coins: 15 })
  await finishAd(page, 'completed')
  await expect(result(page).getByText('Doubled: +15 coins')).toBeVisible()
  await expect(double(page)).toHaveCount(0)
  expect(await stored(page)).toMatchObject({ coins: 30 })
  expect((await stored(page)).doubling).toBeUndefined()
  expect(await adRequests(page)).toEqual(['rewarded'])
})

for (const outcome of ['cancelled', 'unavailable', 'error'] as const) {
  test(`a video that ends as ${outcome} adds nothing and says so`, async ({ page }) => {
    await installPortal(page)
    await winLevelOne(page)
    await double(page).click()
    await finishAd(page, outcome)
    await expect(result(page).getByRole('alert')).toHaveText(en.videoUnavailable)
    await expect(double(page)).toHaveCount(0)
    expect(await stored(page)).toMatchObject({ coins: 15 })
    await page.getByRole('button', { name: en.next }).click()
    await expect(page.locator('.level-label')).toHaveText('Level 2')
  })
}

test('a video that ends after a newer win in another tab pays nothing and keeps that win its own offer', async ({ page, context }) => {
  await installPortal(page)
  await winLevelOne(page)
  await double(page).click()
  await expect.poll(() => adRequests(page)).toEqual(['rewarded'])

  const other = await context.newPage()
  await installPortal(other)
  await other.goto('/')
  await other.getByRole('button', { name: en.continue, exact: true }).click()
  await other.locator('[data-magnet="W1"]').click()
  await other.locator('[data-magnet="S1A"]').click()
  await expect(other.getByRole('dialog', { name: 'Level 2 complete' })).toBeVisible()
  const newer = await stored(other)
  expect(newer).toMatchObject({ coins: 30, doubling: { level: 2 } })

  await finishAd(page, 'completed')
  await expect(result(page)).toBeVisible()
  await expect(page.getByText(/Doubled/)).toHaveCount(0)
  await expect(double(page)).toHaveCount(0)
  expect(await stored(page)).toMatchObject({ coins: 30, doubling: newer.doubling })
})

test('offers no video where the portal has none', async ({ page }) => {
  await winLevelOne(page)
  await expect(result(page).getByText('+15 coins')).toBeVisible()
  await expect(double(page)).toHaveCount(0)
})

test('a replay for the same stars has nothing to double', async ({ page }) => {
  await installPortal(page)
  await seed(page, { results: completed(1) })
  await page.goto('/')
  await page.getByRole('button', { name: en.levels, exact: true }).click()
  await page.locator('[data-level="1"]').click()
  await page.locator('[data-magnet="W1A"]').click()
  await expect(result(page)).toBeVisible()
  await expect(result(page).getByText(/^\+/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Double/ })).toHaveCount(0)
})
