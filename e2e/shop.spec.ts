import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'
import { seed, stored } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const paid = ['parcel-2', 'parcel-3', 'parcel-4', 'parcel-5', 'board-2', 'board-3', 'board-4']

const tile = (page: Page, id: string) => page.locator(`.shop-tile[data-action="${id}"]`)
const shop = (page: Page) => page.getByRole('dialog', { name: en.shop })
const result = (page: Page) => page.getByRole('dialog', { name: 'Level 1 done' })

// The pointer to the next look on the result is the way in that stays put while the title is redrawn.
async function openShop(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: en.levels, exact: true }).click()
  await page.locator('[data-level="1"]').click()
  await page.locator('.game [data-magnet="W1A"]').click()
  await result(page).getByRole('button', { name: /look/ }).click()
  await expect(shop(page)).toBeVisible()
}

const replayed = { results: { 1: { moves: 1, stars: 3 } } }

test('buys a look, wears it on the board and keeps it after a reload', async ({ page }) => {
  await seed(page, { ...replayed, coins: 120 })
  await openShop(page)
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-parcel', 'parcel-1')
  await expect(shop(page).getByLabel('Coins: 120')).toBeVisible()
  await expect(tile(page, 'parcel-1')).toHaveAttribute('data-state', 'equipped')
  await expect(tile(page, 'parcel-2')).toHaveAttribute('data-state', 'affordable')
  await expect(tile(page, 'parcel-3')).toHaveAttribute('data-state', 'short')
  await expect(tile(page, 'parcel-3')).toHaveAccessibleName('Ice, 150 coins, 30 short')

  // A look that is too dear is only looked at: the row below says what is missing and offers no purchase.
  await tile(page, 'parcel-3').click()
  await expect(tile(page, 'parcel-3')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.shop-deal')).toContainText('30 coins short')
  await expect(page.locator('.shop-deal').getByRole('button')).toHaveCount(0)
  expect(await stored(page)).toMatchObject({ coins: 120 })

  await tile(page, 'parcel-2').click()
  await expect(page.locator('.shop-deal')).toContainText('70')
  await page.getByRole('button', { name: /^Buy/ }).click()
  await expect(tile(page, 'parcel-2')).toHaveAttribute('data-state', 'equipped')
  // The pressed tile keeps the focus instead of the focus falling to the way back.
  await expect(tile(page, 'parcel-2')).toBeFocused()
  await expect(tile(page, 'parcel-1')).toHaveAttribute('data-state', 'owned')
  await expect(shop(page).getByLabel('Coins: 70')).toBeVisible()
  await expect(root).toHaveAttribute('data-parcel', 'parcel-2')
  await expect(root).toHaveAttribute('data-board', 'board-1')
  expect(await stored(page)).toMatchObject({ coins: 70, owned: ['parcel-2'], equipped: { parcel: 'parcel-2', board: 'board-1' } })

  await page.reload()
  await expect(root).toHaveAttribute('data-parcel', 'parcel-2')
  await openShop(page)
  // A look that is already owned is put on with one tap and costs nothing.
  await tile(page, 'parcel-1').click()
  await expect(tile(page, 'parcel-1')).toHaveAttribute('data-state', 'equipped')
  await expect(tile(page, 'parcel-2')).toHaveAttribute('data-state', 'owned')
  await expect(root).toHaveAttribute('data-parcel', 'parcel-1')
  expect(await stored(page)).toMatchObject({ coins: 70 })
})

test('shows a purchase made in another tab', async ({ page, context }) => {
  await seed(page, { ...replayed, coins: 60 })
  await openShop(page)
  const other = await context.newPage()
  await openShop(other)
  await tile(other, 'parcel-2').click()
  await other.getByRole('button', { name: /^Buy/ }).click()
  await expect(tile(other, 'parcel-2')).toHaveAttribute('data-state', 'equipped')
  await expect(tile(page, 'parcel-2')).toHaveAttribute('data-state', 'equipped')
  await expect(shop(page).getByLabel('Coins: 10')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-parcel', 'parcel-2')
})

test('points from a win to the next look and opens the shop with the way back to the win', async ({ page }) => {
  await seed(page, { coins: 20 })
  await page.goto('/')
  await page.getByRole('button', { name: en.play, exact: true }).click()
  await page.locator('.game [data-magnet="W1A"]').click()
  await expect(result(page).getByText('+15')).toBeVisible()
  const pointer = result(page).getByRole('button', { name: /Opal look/ })
  await expect(pointer).toContainText('35 / 50')
  await pointer.click()
  await expect(shop(page)).toBeVisible()
  await shop(page).getByRole('button', { name: en.back, exact: true }).click()
  await expect(result(page)).toBeVisible()
  await expect(pointer).toBeFocused()
  await expect(result(page).getByRole('button', { name: en.next })).toHaveClass(/primary/)
})

test('says "ready to buy" once the meter is full', async ({ page }) => {
  await seed(page, { coins: 40 })
  await page.goto('/')
  await page.getByRole('button', { name: en.play, exact: true }).click()
  await page.locator('.game [data-magnet="W1A"]').click()
  await expect(result(page).getByRole('button', { name: /Opal look/ })).toContainText(en.canBuy)
})

test('hides the pointer from a player who owns every look', async ({ page }) => {
  await seed(page, { owned: paid })
  await page.goto('/')
  await page.getByRole('button', { name: en.play, exact: true }).click()
  await page.locator('.game [data-magnet="W1A"]').click()
  await expect(result(page)).toBeVisible()
  await expect(result(page).getByRole('button', { name: /look/ })).toHaveCount(0)
})

for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 740 }, { width: 844, height: 390 }, { width: 568, height: 320 }, { width: 1440, height: 900 }]) {
  test(`fits both groups of looks on ${viewport.width}×${viewport.height} without scrolling`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await seed(page, { ...replayed, coins: 120 })
    await openShop(page)
    await expect(page.locator('.shop-tile')).toHaveCount(9)
    for (const item of await page.locator('.shop-tile').all()) {
      await expect(item).toBeInViewport({ ratio: 1 })
      expect((await item.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    }
    await expect(page.getByRole('button', { name: en.back, exact: true })).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.shop-deal')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight)).toBe(false)
  })
}
