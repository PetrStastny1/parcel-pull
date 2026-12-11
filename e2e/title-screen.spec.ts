import type { Page } from '@playwright/test'
import cs from '../src/i18n/cs.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import { levels } from '../src/levels/index.ts'
import { expect, test } from './fixtures.ts'
import { completed, seed, stored } from './saves.ts'

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

function titleScreen(page: Page) {
  return page.getByRole('region', { name: en.title })
}

function picker(page: Page) {
  return page.getByRole('region', { name: en.levels })
}

const sizes = [{ width: 390, height: 844 }, { width: 360, height: 740 }, { width: 568, height: 320 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]
const locales = [{ locale: 'en-US', copy: en }, { locale: 'cs-CZ', copy: cs }] as const

async function noScroll(page: Page) {
  expect(await page.evaluate(() => ({
    horizontal: document.documentElement.scrollWidth > innerWidth,
    vertical: document.documentElement.scrollHeight > innerHeight,
  }))).toEqual({ horizontal: false, vertical: false })
}

for (const { locale, copy } of locales) {
  for (const viewport of sizes) {
    test.describe(`${locale} ${viewport.width}×${viewport.height}`, () => {
      test.use({ locale, viewport, reducedMotion: 'reduce' })

      test('shows the figures, the board, the way in and three tools without scrolling', async ({ page }) => {
        await seed(page, { results: completed(2), streak: 5, coins: 20 })
        await page.goto('/')
        const title = titleScreen(page)
        await expect(title.getByRole('heading', { level: 1, name: copy.title })).toBeVisible()
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await expect(page.locator('.game')).toBeHidden()
        await expect(title.getByRole('group', { name: `${copy.earnedStars}: 6 ${copy.ofTotal.replace('{total}', '300')}` })).toBeVisible()
        await expect(title.getByRole('group', { name: copy.coinBalance.replace('{count}', '20') })).toBeVisible()

        const play = button(page, copy.continue)
        await expect(play).toBeFocused()
        await expect(play).toHaveAccessibleDescription(copy.level.replace('{count}', '3'))
        const tools = [button(page, copy.levels), button(page, copy.shop), button(page, copy.settings)]
        const playBox = await play.boundingBox()
        if (!playBox) throw new Error('The main button must be visible')
        expect(playBox.height).toBeGreaterThanOrEqual(50)
        for (const tool of tools) {
          const box = await tool.boundingBox()
          if (!box) throw new Error('The tools must be visible')
          expect(box.width).toBeGreaterThanOrEqual(44)
          expect(box.height).toBeGreaterThanOrEqual(44)
        }
        for (const part of [title.locator('.title-stage .board'), title.getByRole('heading'), play, ...tools]) {
          await expect(part).toBeInViewport({ ratio: 1 })
        }
        await noScroll(page)
      })
    })
  }
}

test.describe('a new player', () => {
  test.use({ locale: 'en-US', reducedMotion: 'reduce' })

  test('goes straight into level 1 and finds the title with Continue after a reload', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.game .board')).toBeVisible()
    await expect(titleScreen(page)).toBeHidden()
    await expect.poll(async () => (await stored(page))?.run?.level).toBe(1)
    await page.reload()
    await expect(titleScreen(page)).toBeVisible()
    await expect(button(page, en.continue)).toBeFocused()
  })

  test('reaches the title with Play and a notice when the progress cannot be saved', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Storage denied', 'SecurityError') } })
    })
    await page.goto('/')
    await expect(button(page, en.play)).toBeFocused()
    await expect(titleScreen(page).getByRole('status')).toHaveText(en.progressUnavailable)
    await button(page, en.play).click()
    await expect(page.locator('.game .board')).toBeVisible()
  })
})

test.describe('saved progress', () => {
  test.use({ locale: 'en-US', reducedMotion: 'reduce' })

  test('Continue opens the first level not finished', async ({ page }) => {
    await seed(page, { results: completed(2) })
    await page.goto('/')
    await button(page, en.continue).click()
    await expect(titleScreen(page)).toBeHidden()
    await expect.poll(async () => (await stored(page))?.run?.level).toBe(3)
  })
})

test.describe('title navigation', () => {
  test.use({ locale: 'en-US', reducedMotion: 'reduce' })

  test('opens settings and the level picker over the title and returns focus', async ({ page }) => {
    await seed(page, { results: completed(2) })
    await page.goto('/')
    await button(page, en.settings).click()
    const settings = page.getByRole('dialog', { name: en.settings })
    await expect(settings).toBeVisible()
    await settings.getByRole('button', { name: cs.languageCzech, exact: true }).click()
    await expect(titleScreen(page).getByRole('button', { name: cs.continue, exact: true })).toBeAttached()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(button(page, cs.settings)).toBeFocused()

    await button(page, cs.levels).click()
    await expect(page.getByRole('region', { name: cs.levels })).toBeVisible()
    await expect(titleScreen(page)).toBeHidden()
    await button(page, cs.back).click()
    await expect(button(page, cs.levels)).toBeFocused()

    await button(page, cs.levels).click()
    await page.keyboard.press('Escape')
    await expect(button(page, cs.levels)).toBeFocused()

    await button(page, cs.levels).click()
    await page.locator('[data-level="1"]').click()
    await expect(titleScreen(page)).toBeHidden()
    await expect(page.locator('.game [data-magnet="W1A"]')).toBeVisible()

    await button(page, cs.pause).click()
    await page.getByRole('dialog').getByRole('button', { name: cs.home, exact: true }).click()
    await expect(titleScreen(page)).toBeVisible()
    await expect(page.locator('.game')).toBeHidden()
    await expect(button(page, cs.continue)).toBeFocused()
  })
})

test.describe('level picker', () => {
  test.use({ locale: 'en-US', reducedMotion: 'reduce' })

  const results = { ...completed(23), 21: { moves: 9, stars: 1 }, 22: { moves: 9, stars: 2 } }

  for (const viewport of sizes) {
    test(`shows one world of twenty with every kind of tile at ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await seed(page, { results })
      await page.goto('/')
      await button(page, en.levels).click()
      await expect(picker(page)).toBeVisible()
      // The world of the next level (24) opens, with that level marked and focused.
      await expect(picker(page).getByRole('tab', { name: /^Noon/ })).toHaveAttribute('aria-selected', 'true')
      await expect(page.locator('[data-level]')).toHaveCount(20)
      const next = page.locator('[data-level="24"]')
      await expect(next).toHaveAttribute('aria-current', 'step')
      await expect(next).toBeFocused()
      await expect(page.locator('[data-level="21"]')).toHaveAccessibleName(en.levelEntry.replace('{count}', '21').replace('{stars}', '1'))
      await expect(page.locator('[data-level="23"]')).toHaveClass(/perfect/)
      await expect(page.locator('[data-level="25"]')).toBeDisabled()
      await expect(page.locator('[data-level="25"]')).toHaveAccessibleName(en.lockedLevel.replace('{count}', '25'))
      for (const tile of await page.locator('[data-level]').all()) {
        await expect(tile).toBeInViewport({ ratio: 1 })
        const box = await tile.boundingBox()
        expect(box?.width).toBeGreaterThanOrEqual(44)
        expect(box?.height).toBeGreaterThanOrEqual(44)
      }
      await noScroll(page)
    })
  }

  test('browses a world that is not reached yet and starts a finished level', async ({ page }) => {
    await seed(page, { results })
    await page.goto('/')
    await button(page, en.levels).click()
    await picker(page).getByRole('tab', { name: /^Dusk/ }).click()
    await expect(page.locator('[data-level]')).toHaveCount(20)
    await expect(page.locator('[data-level="61"]')).toBeDisabled()
    await page.keyboard.press('ArrowLeft')
    await expect(picker(page).getByRole('tab', { name: /^Sunset/ })).toHaveAttribute('aria-selected', 'true')
    await picker(page).getByRole('tab', { name: /^Morning/ }).click()
    await page.locator('[data-level="2"]').click()
    await expect(titleScreen(page)).toBeHidden()
    await expect.poll(async () => (await stored(page))?.run?.level).toBe(2)
  })
})

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test.describe(`the small board with ${reducedMotion} motion`, () => {
    test.use({ locale: 'en-US', reducedMotion })

    test(reducedMotion === 'reduce' ? 'stays still' : 'rides a parcel into its dock again and again', async ({ page }) => {
      await seed(page, { results: completed(1) })
      await page.goto('/')
      await expect(button(page, en.continue)).toBeVisible()
      const moving = () => page.locator('.title-stage').evaluate((stage) => stage.getAnimations({ subtree: true }).length > 0)
      if (reducedMotion === 'reduce') {
        await page.waitForTimeout(2500)
        expect(await moving()).toBe(false)
      } else {
        await expect.poll(moving, { timeout: 8000 }).toBe(true)
      }
    })
  })
}

test.describe('the level Continue names', () => {
  test.use({ locale: 'en-US', reducedMotion: 'reduce' })

  for (const { name, moves, target } of [
    { name: 'a board with moves on it', moves: 1, target: 38 }, { name: 'the first unfinished level over a board without a move', moves: 0, target: 13 },
  ]) {
    test(`is the one it opens: ${name}`, async ({ page }) => {
      const { initial, minimum } = levels[37]
      const run = { level: 38, positions: initial, history: Array.from({ length: moves }, () => initial), won: false }
      await seed(page, { results: { ...completed(12), 38: { moves: minimum, stars: 3 } }, run })
      await page.goto('/')
      const play = button(page, en.continue)
      await expect(play).toHaveAccessibleDescription(`Level ${target}`)
      await expect(play).toContainText(`Level ${target}`)
      const world = () => page.evaluate(() => /bg-(\d)/.exec(document.documentElement.style.getPropertyValue('--bg-image'))?.[1])
      const titleWorld = await world()
      expect(titleWorld).toBe(String(Math.ceil(target / 20)))
      await play.click()
      await expect(page.locator('.level-label')).toHaveText(`Level ${target}`)
      expect(await world()).toBe(titleWorld)
    })
  }
})
