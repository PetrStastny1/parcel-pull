import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'
import { completed, seed } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const sizes = [[390, 844], [360, 740], [844, 390], [821, 462], [568, 320], [1366, 768], [1440, 900], [1920, 1080], [320, 480], [320, 568], [375, 553]]

async function inside(page: Page, selector: string, width: number, height: number) {
  const box = await page.locator(selector).first().boundingBox()
  if (!box) throw new Error(`${selector} must be on screen`)
  expect(box.x, selector).toBeGreaterThanOrEqual(-1)
  expect(box.y, selector).toBeGreaterThanOrEqual(-1)
  expect(box.x + box.width, selector).toBeLessThanOrEqual(width + 1)
  expect(box.y + box.height, selector).toBeLessThanOrEqual(height + 1)
  return box
}

for (const [width, height] of sizes) {
  for (const level of [1, 100]) {
    test(`level ${level} fits ${width}×${height} without scrolling, on the hall of its orientation`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      if (level > 1) await seed(page, { results: completed(level - 1) })
      await page.goto('/')
      // A new player goes straight into level 1.
      if (level > 1) await page.getByRole('button', { name: en.continue, exact: true }).click()
      await expect(page.locator('.level-label')).toHaveText(`Level ${level}`)
      await expect(page.locator('.game .board')).toBeVisible()
      const portrait = height > width * 1.05
      // The hall fills the window with a 12 px margin and shows the picture made for the orientation.
      const hall = await page.locator('#hall').boundingBox()
      expect(hall!.x).toBeLessThanOrEqual(-11)
      expect(hall!.y).toBeLessThanOrEqual(-11)
      expect(hall!.x + hall!.width).toBeGreaterThanOrEqual(width + 11)
      expect(hall!.y + hall!.height).toBeGreaterThanOrEqual(height + 11)
      const picture = await page.evaluate(() => document.documentElement.style.getPropertyValue('--bg-image'))
      expect(picture.includes('-tall')).toBe(portrait)
      expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]))
        .toEqual([width, height])
      // A short phone has no room for the gauge under the stars.
      const hud = ['.level-label', '.purse', '.moves', '.score', '.cargo', '.act-undo', '.act-restart', '.nav-home', '.nav-pause']
      for (const selector of portrait && height < 640 ? hud : [...hud, '.gauge']) {
        await inside(page, selector, width, height)
      }
      // Every magnet is a 44 px target along its edge as well as across it.
      for (const magnet of await page.locator('.game .board .magnet').all()) {
        const box = await magnet.boundingBox()
        expect(box!.width).toBeGreaterThanOrEqual(44)
        expect(box!.height).toBeGreaterThanOrEqual(44)
      }
      // The board and its frame stay whole in the window.
      const cell = await page.locator('.stage').evaluate((stage) => parseFloat(getComputedStyle(stage).getPropertyValue('--cell')))
      const stage = await inside(page, '.stage', width, height)
      expect(stage.x - 0.72 * cell).toBeGreaterThanOrEqual(-1)
      expect(stage.x + stage.width + 0.72 * cell).toBeLessThanOrEqual(width + 1)
      expect(stage.y - 0.72 * cell).toBeGreaterThanOrEqual(-1)
      expect(stage.y + stage.height + 0.72 * cell).toBeLessThanOrEqual(height + 1)
      // The first magnet has the keyboard focus on the board.
      await expect(page.locator('.game .board :focus')).toHaveCount(1)
    })
  }
}
