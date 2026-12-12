import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { levels, tutorialLevels } from '../src/levels/index.ts'
import { expect, test } from './fixtures.ts'
import { blockingRoute, hintedMagnet } from './routes.ts'
import { completed, seed } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const guide = (page: Page) => page.locator('.tutorial-magnet')
const hand = (page: Page) => page.locator('.hand')
const introduced = (page: Page) => page.locator('.tutorial-feature')
const hintButton = (page: Page) => page.locator('.act-hint')

// How many first moves the hand points out; the third level has none.
const handMoves: Record<number, number> = { 1: 1, 2: 2, 3: 0, 41: 1, 53: 2, 65: 1 }

async function openLevel(page: Page, id: number, saved: object = {}) {
  if (id > 1 || Object.keys(saved).length) await seed(page, { ...(id > 1 ? { results: completed(id - 1) } : {}), ...saved })
  await page.goto('/')
  // A new player is already in level 1.
  if (id > 1) await page.getByRole('button', { name: en.continue, exact: true }).click()
  await expect(page.locator('.level-label')).toHaveText(`Level ${id}`)
}

for (const id of tutorialLevels) {
  test(`the hand leads through the first ${handMoves[id]} moves of level ${id} and then leaves`, async ({ page }) => {
    await openLevel(page, id)
    await expect(page.locator('.lesson')).toHaveText(en[`lesson-${id}` as keyof typeof en])
    if (handMoves[id] === 0) await expect(hand(page)).toHaveCount(0)
    for (let move = 0; move < handMoves[id]; move++) {
      await expect(guide(page)).toHaveCount(1)
      await expect(hand(page)).toHaveCount(1)
      await guide(page).click()
      await expect(page.locator('.moves-count')).toHaveText(String(move + 1))
    }
    if (handMoves[id] > 0) expect(levels[id - 1].minimum).toBeGreaterThanOrEqual(handMoves[id])
    await expect(guide(page)).toHaveCount(0)
    await expect(hand(page)).toHaveCount(0)
    // The line stays the whole level.
    await expect(page.locator('.lesson')).toBeVisible()
  })
}

test('the hand shows again after Restart', async ({ page }) => {
  await openLevel(page, 53)
  await guide(page).click()
  await guide(page).click()
  await expect(hand(page)).toHaveCount(0)
  await page.getByRole('button', { name: en.restart, exact: true }).click()
  await expect(hand(page)).toHaveCount(1)
})

for (const { id, elements } of [
  { id: 41, elements: ['.crate'] },
  { id: 53, elements: ['.magnet.toggle'] },
  { id: 65, elements: ['.cell.switch', '.cell.gate'] },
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
    await expect(page.locator('.moves-count')).toHaveText('1')
    await expect(introduced(page)).toHaveCount(0)
    await page.getByRole('button', { name: en.undo, exact: true }).click()
    await expect(introduced(page)).toHaveCount(elements.length)
  })
}

test('level 3 has no hand and its dead end lights Undo', async ({ page }) => {
  await openLevel(page, 3)
  await expect(hand(page)).toHaveCount(0)
  for (const { id } of blockingRoute(levels[2])) await page.locator(`.game [data-magnet="${id}"]`).click()
  await expect(page.getByRole('status')).toContainText(en.deadEnd)
  await expect(page.locator('.act-undo')).toHaveAttribute('data-suggested', '')
  await page.getByRole('button', { name: en.undo, exact: true }).click()
  await expect(page.locator('.act-undo')).not.toHaveAttribute('data-suggested', '')
})

test('a board that teaches nothing marks nothing', async ({ page }) => {
  await openLevel(page, 4)
  await expect(page.locator('.tutorial-magnet, .tutorial-feature, .hand, .lesson:not([hidden])')).toHaveCount(0)
})

test('the panel counts the moves and the stars a win would earn now', async ({ page }) => {
  await openLevel(page, 53)
  const now = (count: number) => page.getByRole('img', { name: `Stars for a win now: ${count}` })
  const toggle = page.locator('.game [data-magnet="E1T"]')
  // Level 53 takes four moves; the toggle magnet pulls and pushes in turn, so every pull counts.
  for (const [moves, stars] of [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 2], [6, 2], [7, 1]]) {
    if (moves > 0) await toggle.click()
    await expect(page.locator('.moves-count')).toHaveText(String(moves))
    await expect(now(stars)).toBeVisible()
  }
  await page.getByRole('button', { name: en.undo, exact: true }).click()
  await expect(now(2)).toBeVisible()
})

test('a hint stays unavailable while the hand shows the same move, and works afterwards', async ({ page }) => {
  // Level 41 has a hand on its first move only; 100 coins would pay for a hint.
  await openLevel(page, 41, { coins: 100 })
  await expect(hand(page)).toHaveCount(1)
  await expect(hintButton(page)).toBeDisabled()
  await guide(page).click()
  await expect(hand(page)).toHaveCount(0)
  await expect(hintButton(page)).toBeEnabled()
})

test('a hint works from the start on the level without a hand', async ({ page }) => {
  await openLevel(page, 4, { coins: 100 })
  await expect(hintButton(page)).toBeEnabled()
})

test('levels one to three never offer a hint', async ({ page }) => {
  await openLevel(page, 3, { coins: 100 })
  await expect(hintButton(page)).toBeHidden()
})
