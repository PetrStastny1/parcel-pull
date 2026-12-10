import type { Page } from '@playwright/test'
import cs from '../src/i18n/cs.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'
import { completed, seed, stored } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const paid = ['parcel-2', 'parcel-3', 'parcel-4', 'parcel-5', 'board-2', 'board-3', 'board-4']

function look(page: Page, id: string) {
  return page.locator(`.shop-item[data-action="${id}"]`)
}

function balance(page: Page) {
  return page.getByRole('button', { name: /^Shop, coins/ })
}

test('buys a look, wears it on the board and keeps it after a reload', async ({ page }) => {
  await seed(page, { results: completed(1), coins: 120 })
  await page.goto('/')
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-parcel', 'parcel-1')
  await balance(page).click()
  const shop = page.getByRole('dialog', { name: en.shop })
  await expect(shop.getByText('Coins: 120')).toBeVisible()
  await expect(look(page, 'parcel-1')).toHaveText('Glass In use')
  await expect(look(page, 'parcel-2')).toHaveText('Opal 50 coins')
  await expect(look(page, 'board-2')).toHaveText('Rose quartz 100 coins')
  await expect(look(page, 'parcel-3')).toHaveText('Ice 150 coins, 30 short')
  await expect(look(page, 'parcel-3')).toBeDisabled()

  await look(page, 'parcel-2').click()
  await expect(look(page, 'parcel-2')).toHaveText('Opal In use')
  await expect(look(page, 'parcel-2')).toBeFocused()
  await expect(look(page, 'parcel-1')).toHaveText('Glass Owned')
  await expect(look(page, 'board-2')).toHaveText('Rose quartz 100 coins, 30 short')
  await expect(shop.getByText('Coins: 70')).toBeVisible()
  await expect(root).toHaveAttribute('data-parcel', 'parcel-2')
  await expect(root).toHaveAttribute('data-board', 'board-1')
  expect(await stored(page)).toMatchObject({ coins: 70, owned: ['parcel-2'], equipped: { parcel: 'parcel-2', board: 'board-1' } })

  await page.keyboard.press('Escape')
  await expect(balance(page)).toBeFocused()
  await expect(balance(page)).toHaveText('70')
  await page.reload()
  await expect(root).toHaveAttribute('data-parcel', 'parcel-2')
  await balance(page).click()
  await look(page, 'parcel-1').click()
  await expect(look(page, 'parcel-1')).toHaveText('Glass In use')
  await expect(look(page, 'parcel-2')).toHaveText('Opal Owned')
  await expect(root).toHaveAttribute('data-parcel', 'parcel-1')
  expect(await stored(page)).toMatchObject({ coins: 70 })
})

test('shows a purchase made in another tab', async ({ page, context }) => {
  await seed(page, { results: completed(1), coins: 60 })
  await page.goto('/')
  await balance(page).click()
  const other = await context.newPage()
  await other.goto('/')
  await balance(other).click()
  await look(other, 'parcel-2').click()
  await expect(look(other, 'parcel-2')).toHaveText('Opal In use')
  await expect(look(page, 'parcel-2')).toHaveText('Opal In use')
  await expect(page.getByRole('dialog').getByText('Coins: 10')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-parcel', 'parcel-2')
})

test('points from a win to the next look and opens the shop with the way back to the win', async ({ page }) => {
  await seed(page, { coins: 20 })
  await page.goto('/')
  await page.getByRole('button', { name: en.play, exact: true }).click()
  await page.locator('[data-magnet="W1A"]').click()
  const result = page.getByRole('dialog', { name: 'Level 1 complete' })
  await expect(result.getByText('+15 coins')).toBeVisible()
  const pointer = result.getByRole('button', { name: /Next look/ })
  await expect(pointer).toHaveText('Next look: Opal 35 / 50 coins')
  await pointer.click()
  await expect(page.getByRole('dialog', { name: en.shop })).toBeVisible()
  await page.getByRole('button', { name: en.back, exact: true }).click()
  await expect(result).toBeVisible()
  await expect(pointer).toBeFocused()
  await expect(result.getByRole('button', { name: en.next })).toHaveClass(/primary/)
})

test('hides the pointer from a player who owns every look', async ({ page }) => {
  await seed(page, { owned: paid })
  await page.goto('/')
  await page.getByRole('button', { name: en.play, exact: true }).click()
  await page.locator('[data-magnet="W1A"]').click()
  await expect(page.getByRole('dialog', { name: 'Level 1 complete' })).toBeVisible()
  await expect(page.getByText('Next look')).toHaveCount(0)
})

for (const viewport of [{ width: 320, height: 480 }, { width: 568, height: 320 }]) {
  test.describe(`Czech ${viewport.width}×${viewport.height}`, () => {
    test.use({ locale: 'cs-CZ', viewport })

    test('fits both groups of looks with large targets', async ({ page }) => {
      await seed(page, { results: completed(1), coins: 120 })
      await page.goto('/')
      await page.getByRole('button', { name: 'Obchod, mince: 120' }).click()
      const shop = page.getByRole('dialog', { name: cs.shop })
      await expect(shop.getByRole('heading', { level: 2 })).toHaveText([cs.shopParcels, cs.shopBoards])
      await expect(shop.locator('.shop-item')).toHaveCount(9)
      for (const item of await shop.locator('.shop-item').all()) {
        await item.scrollIntoViewIfNeeded()
        expect((await item.boundingBox())?.height).toBeGreaterThanOrEqual(44)
        expect(await item.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
      }
      await expect(shop.locator('.dialog-close')).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
    })
  })
}
