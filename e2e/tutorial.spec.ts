import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { levels, tutorialLevels } from '../src/levels/index.ts'
import { expect, test } from './fixtures.ts'
import { blockingRoute, hintedMagnet } from './routes.ts'
import { completed, seed } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const guide = (page: Page) => page.locator('.tutorial-magnet')
const introduced = (page: Page) => page.locator('.tutorial-feature')

async function openLevel(page: Page, id: number) {
  if (id > 1) await seed(page, { results: completed(id - 1) })
  await page.goto('/')
  // A new player is already in level 1.
  if (id > 1) await page.getByRole('button', { name: en.continue, exact: true }).click()
  await expect(page.locator('.level-label')).toHaveText(`Level ${id}`)
}

for (const id of tutorialLevels) {
  test(`the marked magnets alone lead through level ${id} in the fewest moves`, async ({ page }) => {
    await openLevel(page, id)
    for (let move = 1; move <= levels[id - 1].minimum; move++) {
      await expect(guide(page)).toHaveCount(1)
      await guide(page).click()
      if (move < levels[id - 1].minimum) await expect(page.locator('.moves')).toHaveText(`Moves: ${move}`)
    }
    await expect(page.getByRole('dialog', { name: `Level ${id} complete` }).getByRole('img', { name: 'Stars: 3' })).toBeVisible()
  })
}

for (const { id, elements } of [
  { id: 21, elements: ['.magnet.toggle'] },
  { id: 41, elements: ['.crate'] },
  { id: 61, elements: ['.cell.switch', '.cell.gate'] },
]) {
  test(`level ${id} marks its new element without words until the first move`, async ({ page }) => {
    await openLevel(page, id)
    await expect(introduced(page)).toHaveCount(elements.length)
    for (const element of elements) {
      const mark = page.locator(`${element}.tutorial-feature`)
      await expect(mark).toHaveCount(1)
      expect(await mark.evaluate((part) => [getComputedStyle(part).animationName, getComputedStyle(part, '::before').animationName]))
        .toEqual(['none', 'none'])
    }
    await expect(guide(page)).toHaveAttribute('data-magnet', hintedMagnet(levels[id - 1]).id)
    await page.waitForTimeout(2000)
    await expect(introduced(page)).toHaveCount(elements.length)
    await guide(page).click()
    await expect(page.locator('.moves')).toHaveText('Moves: 1')
    await expect(introduced(page)).toHaveCount(0)
    await page.getByRole('button', { name: en.undo, exact: true }).click()
    await expect(introduced(page)).toHaveCount(elements.length)
  })
}

test('a dead end takes the mark away and Undo brings it back', async ({ page }) => {
  await openLevel(page, 5)
  for (const { id } of blockingRoute(levels[4])) await page.locator(`[data-magnet="${id}"]`).click()
  await expect(page.getByRole('status')).toContainText(en.deadEnd)
  await expect(guide(page)).toHaveCount(0)
  await expect(page.locator('.tutorial-cell')).toHaveCount(0)
  await page.getByRole('button', { name: en.undo, exact: true }).click()
  await expect(guide(page)).toHaveCount(1)
})

test('a board that teaches nothing marks nothing', async ({ page }) => {
  await openLevel(page, 6)
  await expect(page.locator('.tutorial-magnet, .tutorial-feature, .tutorial-cell')).toHaveCount(0)
})

test('the panel counts the moves and the stars a win would earn now', async ({ page }) => {
  await openLevel(page, 21)
  const now = (count: number) => page.locator('.stars-now').getByRole('img', { name: `Stars for a win now: ${count}` })
  const toggle = page.locator('[data-magnet="W1T"]')
  // Level 21 takes three moves.
  for (const [moves, stars] of [[0, 3], [1, 3], [2, 3], [3, 3], [4, 2], [5, 2], [6, 1]]) {
    if (moves > 0) await toggle.click()
    await expect(page.locator('.moves')).toHaveText(`Moves: ${moves}`)
    await expect(now(stars)).toBeVisible()
  }
  await page.getByRole('button', { name: en.undo, exact: true }).click()
  await expect(now(2)).toBeVisible()
})
