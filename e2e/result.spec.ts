import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { boards } from '../src/levels/boards.ts'
import { levels } from '../src/levels/index.ts'
import { shortestRoute } from '../tools/solver/solve.ts'
import { expect, test } from './fixtures.ts'
import { completed, seed, stored } from './saves.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const result = (page: Page, level: number) => page.getByRole('dialog', { name: `Level ${level} done` })

// Waits for each ride, because a press during the slide of the previous one is ignored.
async function solve(page: Page, id: number) {
  for (const { magnet } of shortestRoute(boards[id - 1])!.moves) {
    await page.locator(`.game button[data-magnet="${magnet.id}"]`).click()
    await expect.poll(() => page.locator('.game .board').evaluate((board) => board.getAnimations({ subtree: true })
      .filter((animation) => !(animation instanceof CSSAnimation || animation instanceof CSSTransition)).length)).toBe(0)
  }
}

async function playFirstUnfinished(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: en.continue, exact: true }).or(page.getByRole('button', { name: en.play, exact: true })).first().click()
}

test('shows three stars, the moves and the coins of a best win', async ({ page }) => {
  await seed(page, { coins: 20, streak: 2 })
  await playFirstUnfinished(page)
  await solve(page, 1)
  const card = result(page, 1)
  await expect(card.getByRole('img', { name: 'Stars: 3' })).toBeVisible()
  await expect(card.getByText(en.bestRoute)).toBeVisible()
  await expect(card.getByLabel('Moves: 1')).toBeVisible()
  await expect(card.getByLabel('+15 coins, Coins: 35')).toBeVisible()
  await expect(card.getByText('you have 35')).toBeVisible()
  await expect(card.getByText('Streak 3')).toBeVisible()
  await expect(card.getByRole('button', { name: en.next })).toHaveClass(/primary/)
  await expect(card.locator('.primary')).toHaveCount(1)
  await expect(card.getByRole('button', { name: en.replay })).toBeVisible()
  await expect(card.getByRole('button', { name: en.levels })).toBeVisible()
  // The cross leads home, to the title.
  await card.getByRole('button', { name: en.close }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: en.continue, exact: true })).toBeVisible()
})

test('says how many moves three stars take after a win with fewer, and pays only the new stars', async ({ page }) => {
  const start = levels[0].initial
  await seed(page, { run: { level: 1, positions: start, history: [start, start, start], won: false }, coins: 0 })
  await playFirstUnfinished(page)
  await page.locator('.game [data-magnet="W1A"]').click()
  const card = result(page, 1)
  await expect(card.getByRole('img', { name: 'Stars: 1' })).toBeVisible()
  await expect(card.getByText('Three stars take 1 move')).toBeVisible()
  await expect(card.locator('.won-trophy-box img')).toHaveCount(3)
  await expect(card.locator('.won-trophy-box img[src*="star-empty"]')).toHaveCount(2)
  expect(await stored(page)).toMatchObject({ coins: 5 })
})

test('a replay for the same stars shows only the wallet and no doubling', async ({ page }) => {
  await seed(page, { results: completed(1), coins: 40 })
  await page.goto('/')
  await page.getByRole('button', { name: en.levels, exact: true }).click()
  await page.locator('[data-level="1"]').click()
  await solve(page, 1)
  const card = result(page, 1)
  await expect(card.getByLabel('Coins: 40')).toBeVisible()
  await expect(card.getByText(/\+\d/)).toHaveCount(0)
  await expect(card.getByRole('button', { name: /^Double/ })).toHaveCount(0)
})

test('a tenth level offers the chest, and its card shows the coins that were paid with the win', async ({ page }) => {
  await seed(page, { results: completed(9), coins: 30, streak: 5 })
  await playFirstUnfinished(page)
  await solve(page, 10)
  const card = result(page, 10)
  await expect(card.getByRole('button', { name: en.openChest })).toHaveClass(/primary/)
  await expect(card.getByRole('button', { name: en.next })).toHaveCount(0)
  await expect(card.getByText('you have 45')).toBeVisible()
  expect(await stored(page)).toMatchObject({ coins: 145, chestsOpened: 1 })
  await card.getByRole('button', { name: en.openChest }).click()

  const chest = page.getByRole('dialog', { name: en.chestTitle })
  await expect(chest.getByText(en.chestDetail)).toBeVisible()
  await expect(chest.getByText('+100')).toBeVisible()
  await expect(chest.getByText('you have 145')).toBeVisible()
  await expect(chest.getByRole('button', { name: en.next })).toHaveClass(/primary/)
  await expect(chest.getByRole('button', { name: en.close })).toBeVisible()
  expect(await stored(page)).toMatchObject({ coins: 145, chestsOpened: 1 })
  await chest.getByRole('button', { name: en.next }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('the last level goes on through its chest to the end of the campaign', async ({ page }) => {
  await seed(page, { results: completed(99), coins: 40, streak: 5 })
  await playFirstUnfinished(page)
  await solve(page, 100)
  const card = result(page, 100)
  await card.getByRole('button', { name: en.openChest }).click()
  const chest = page.getByRole('dialog', { name: en.chestTitle })
  await chest.getByRole('button', { name: en.continue }).click()

  const finale = page.getByRole('dialog', { name: en.gameWon })
  await expect(finale.getByText(en.gameWonDetail)).toBeVisible()
  await expect(finale.getByLabel('Stars: 300')).toBeVisible()
  await expect(finale.getByText('of 300')).toBeVisible()
  await expect(finale.getByLabel('Coins: 155')).toBeVisible()
  await expect(finale.getByRole('button', { name: en.pickLevel })).toHaveClass(/primary/)
  await expect(finale.getByRole('button', { name: en.shop })).toBeVisible()
  await expect(finale.getByRole('button', { name: en.home })).toBeVisible()
  await finale.getByRole('button', { name: en.home }).click()
  await expect(page.getByRole('button', { name: en.continue, exact: true })).toBeVisible()
})

test('the end of the campaign with missing stars asks to get more', async ({ page }) => {
  const results = { ...completed(99), 5: { moves: levels[4].minimum + 2, stars: 2 } }
  await seed(page, { results, coins: 40 })
  await playFirstUnfinished(page)
  await solve(page, 100)
  await result(page, 100).getByRole('button', { name: en.openChest }).click()
  await page.getByRole('dialog', { name: en.chestTitle }).getByRole('button', { name: en.continue }).click()
  const finale = page.getByRole('dialog', { name: en.gameWon })
  await expect(finale.getByLabel('Stars: 299')).toBeVisible()
  await finale.getByRole('button', { name: en.fillStars }).click()
  // The picker is one world of twenty, opened on the last level of the finished campaign.
  await expect(page.getByRole('region', { name: en.levels })).toBeVisible()
  await expect(page.locator('[data-level="100"]')).toBeVisible()
})

for (const viewport of [
  { width: 390, height: 844 }, { width: 360, height: 740 }, { width: 320, height: 480 }, { width: 844, height: 390 }, { width: 821, height: 462 },
  { width: 568, height: 320 }, { width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 },
]) {
  test(`keeps the result, the chest and the finale on ${viewport.width}×${viewport.height} whole and without scrolling`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await seed(page, { results: completed(99), coins: 40, streak: 5 })
    await playFirstUnfinished(page)
    await solve(page, 100)
    const fits = async (name: string) => {
      const card = page.getByRole('dialog', { name })
      await expect(card).toBeVisible()
      await expect(card).toBeInViewport({ ratio: 1 })
      await expect(card.getByRole('button', { name: en.close })).toBeInViewport({ ratio: 1 })
      // Every button lies whole inside the card, and the card inside the window.
      await expect.poll(() => card.evaluate((element) => {
        const frame = element.getBoundingClientRect()
        return [...element.querySelectorAll('button')].every((button) => {
          const box = button.getBoundingClientRect()
          return box.width > 0 && box.top >= Math.max(frame.top, 0) && box.bottom <= Math.min(frame.bottom, innerHeight)
            && box.left >= Math.max(frame.left, 0) && box.right <= Math.min(frame.right, innerWidth)
        })
      })).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight)).toBe(false)
    }
    await fits('Level 100 done')
    await page.getByRole('button', { name: en.openChest }).click()
    await fits(en.chestTitle)
    await page.getByRole('button', { name: en.continue }).click()
    await fits(en.gameWon)
  })
}

async function replayLevel(page: Page, id: number) {
  await page.goto('/')
  await page.getByRole('button', { name: en.levels, exact: true }).click()
  await page.getByRole('tab').nth(Math.floor((id - 1) / 20)).click()
  await page.locator(`[data-level="${id}"]`).click()
  await expect(page.locator('.level-label')).toHaveText(`Level ${id}`)
  await solve(page, id)
}

test('a replayed level with the next one locked leads to the levels, not to the end of the campaign', async ({ page }) => {
  await seed(page, { results: { ...completed(11), 38: { moves: levels[37].minimum, stars: 3 } } })
  await replayLevel(page, 38)
  const card = result(page, 38)
  await expect(card.locator('.primary')).toHaveText(en.levels)
  await expect(card.locator('.primary')).toHaveCount(1)
  await expect(card.getByRole('button', { name: en.continue })).toHaveCount(0)
  await expect(card.getByRole('button', { name: en.next })).toHaveCount(0)
  await expect(card.getByRole('button', { name: en.levels, exact: true })).toHaveCount(1)
  await expect(card.getByRole('button', { name: en.home })).toBeVisible()
  await card.locator('.primary').click()
  await expect(page.getByRole('region', { name: en.levels })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card.getByRole('button', { name: en.levels, exact: true })).toBeFocused()
})

test('a replayed level goes on to the next one that is open beyond the unbroken row', async ({ page }) => {
  const won = (id: number) => ({ moves: levels[id - 1].minimum, stars: 3 })
  await seed(page, { results: { ...completed(11), 38: won(38), 39: won(39) } })
  await replayLevel(page, 38)
  await result(page, 38).getByRole('button', { name: en.next }).click()
  await expect(page.locator('.level-label')).toHaveText('Level 39')
})

test('the last level of an unfinished campaign leads to the levels', async ({ page }) => {
  await seed(page, { results: { ...completed(11), 100: { moves: levels[99].minimum, stars: 3 } } })
  await replayLevel(page, 100)
  await expect(result(page, 100).locator('.primary')).toHaveText(en.levels)
})

test('counts to the next chest that still pays after a new game', async ({ page }) => {
  await seed(page, { results: completed(2), chestsOpened: 2, campaign: 1 })
  await page.goto('/')
  await expect(page.locator('.title-ahead').first()).toContainText('in 28 levels')
  await page.getByRole('button', { name: en.continue, exact: true }).click()
  await solve(page, 3)
  await expect(result(page, 3).locator('.won-mini').first()).toContainText('in 27 levels')
})

test('promises no chest once every chest has been paid', async ({ page }) => {
  await seed(page, { results: completed(2), chestsOpened: 10, campaign: 1 })
  await page.goto('/')
  await expect(page.locator('.title-ahead')).toHaveCount(1)
  await expect(page.locator('.title-ahead')).not.toContainText(en.chest)
})

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('Home does nothing while the win flashes, so no win waits over the next board', async ({ page }) => {
    await seed(page, { coins: 0 })
    await playFirstUnfinished(page)
    await page.locator('[data-magnet="W1A"]').click()
    // The winning ride and its flash take over a second; Home is pressed all the way through it.
    await page.getByRole('button', { name: en.home, exact: true }).evaluate((home: HTMLElement) => new Promise<void>((finished) => {
      const press = () => {
        if (document.querySelector('dialog[open]')) return finished()
        home.click()
        window.setTimeout(press, 50)
      }
      press()
    }))
    await expect(page.locator('.title-screen')).toBeHidden()
    const card = result(page, 1)
    await expect(card).toBeVisible()
    await card.getByRole('button', { name: en.close }).click()
    await page.getByRole('button', { name: en.continue, exact: true }).click()
    await expect(page.locator('.level-label')).toHaveText('Level 2')
    const first = shortestRoute(boards[1])!.moves[0].magnet.id
    await page.locator(`button[data-magnet="${first}"]`).click()
    await expect(page.locator('.moves-count')).toHaveText('1')
    await page.waitForTimeout(1500)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })
})
