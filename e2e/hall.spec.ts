import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'
import { completed, seed } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const sizes = [[390, 844], [360, 740], [844, 390], [821, 462], [568, 320], [1366, 768], [1440, 900], [1920, 1080]]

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
      await page.getByRole('button', { name: level > 1 ? en.continue : en.play, exact: true }).click()
      await expect(page.locator('.level-label')).toHaveText(`Level ${level}`)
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
      for (const selector of ['.level-label', '.purse', '.moves', '.score', '.gauge', '.cargo', '.act-undo', '.act-restart', '.nav-home', '.nav-pause']) {
        await inside(page, selector, width, height)
      }
      // The board and its frame stay whole in the window.
      const cell = await page.locator('.stage').evaluate((stage) => parseFloat(getComputedStyle(stage).getPropertyValue('--cell')))
      const stage = await inside(page, '.stage', width, height)
      expect(stage.x - 0.72 * cell).toBeGreaterThanOrEqual(-1)
      expect(stage.x + stage.width + 0.72 * cell).toBeLessThanOrEqual(width + 1)
      expect(stage.y - 0.72 * cell).toBeGreaterThanOrEqual(-1)
      expect(stage.y + stage.height + 0.72 * cell).toBeLessThanOrEqual(height + 1)
      // The first magnet has the keyboard focus on the board.
      await expect(page.locator('.board :focus')).toHaveCount(1)
    })
  }
}
