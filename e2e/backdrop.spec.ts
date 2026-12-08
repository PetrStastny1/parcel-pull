import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

// The artwork's outer neon frame and the inside of its panel, as fractions of each picture.
const artwork = {
  landscape: { frame: { x: [0.25, 0.75], y: [0.14, 0.86] }, panel: { x: [0.249, 0.751], y: [0.194, 0.806] } },
  portrait: { frame: { x: [0.12, 0.88], y: [0.22, 0.70] }, panel: { x: [0.124, 0.875], y: [0.236, 0.693] } },
}
const sizes = [
  { width: 1920, height: 1080, cover: true },
  { width: 2560, height: 1440, cover: true },
  { width: 1366, height: 768, cover: true },
  { width: 2560, height: 1080, cover: false, blurredSides: true },
  { width: 390, height: 844, cover: false, croppedSides: true },
]

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

async function hall(page: Page) {
  const box = await page.locator('.scenery').boundingBox()
  if (!box) throw new Error('The artwork must be on screen')
  const kind = await page.evaluate(() => document.documentElement.dataset.scene)
  const { frame, panel } = artwork[kind === 'portrait' ? 'portrait' : 'landscape']
  const at = (span: number[], start: number, size: number) => span.map((part) => start + size * part)
  return {
    box,
    frame: { x: at(frame.x, box.x, box.width), y: at(frame.y, box.y, box.height) },
    middle: { x: box.x + box.width * (panel.x[0] + panel.x[1]) / 2, y: box.y + box.height * (panel.y[0] + panel.y[1]) / 2 },
  }
}

for (const size of sizes) {
  test(`the hall fills ${size.width}×${size.height} as far as its frame stays whole, with the title and board on the panel`, async ({ page }) => {
    await page.setViewportSize(size)
    await page.goto('/')
    const { box, frame, middle } = await hall(page)
    expect(frame.x[0]).toBeGreaterThanOrEqual(-1)
    expect(frame.y[0]).toBeGreaterThanOrEqual(-1)
    expect(frame.x[1]).toBeLessThanOrEqual(size.width + 1)
    expect(frame.y[1]).toBeLessThanOrEqual(size.height + 1)
    if (size.cover) {
      expect(box.x).toBeLessThanOrEqual(0)
      expect(box.y).toBeLessThan(0)
      expect(box.x + box.width).toBeGreaterThanOrEqual(size.width)
      expect(box.y + box.height).toBeGreaterThan(size.height)
    }
    if ('blurredSides' in size) {
      expect(Math.abs(box.width - size.height * 1.78)).toBeLessThanOrEqual(1)
      expect(box.x).toBeGreaterThan(0)
    }
    if ('croppedSides' in size) expect(box.x).toBeLessThan(0)

    const card = await page.locator('.title-card').boundingBox()
    if (!card) throw new Error('The title card must be on screen')
    expect(Math.abs(card.x + card.width / 2 - middle.x)).toBeLessThanOrEqual(2)
    expect(Math.abs(card.y + card.height / 2 - middle.y)).toBeLessThanOrEqual(2)

    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await expect(page.locator('.board :focus')).toHaveCount(1)
    const board = await page.locator('.stage').boundingBox()
    if (!board) throw new Error('The board must be on screen')
    expect(Math.abs(board.x + board.width / 2 - middle.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(board.y + board.height / 2 - middle.y)).toBeLessThanOrEqual(1)
    expect(board.x).toBeGreaterThanOrEqual(frame.x[0])
    expect(board.x + board.width).toBeLessThanOrEqual(frame.x[1])
    expect(board.y).toBeGreaterThanOrEqual(frame.y[0])
    expect(board.y + board.height).toBeLessThanOrEqual(frame.y[1])
  })
}
