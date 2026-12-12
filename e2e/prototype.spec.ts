import { expect, test } from './fixtures.ts'
import type { Page } from '@playwright/test'
import { boards } from '../src/levels/boards.ts'
import { levels } from '../src/levels/index.ts'
import { blockingRoute, solution } from './routes.ts'
import { seed } from './saves.ts'

const routes = boards.map(({ id }) => solution(id))

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

function magnet(page: Page, id: string) {
  return page.locator(`.game button[data-magnet="${id}"]`)
}

function action(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

function moves(page: Page, count: number) {
  return page.locator('.moves-count').filter({ hasText: new RegExp(`^${count}$`) })
}

async function pull(page: Page, route: string) {
  for (const id of route.split(' ')) await magnet(page, id).click()
}

async function start(page: Page) {
  await page.goto('/')
}

async function checkFit(page: Page) {
  await expect(page.locator('.game .board')).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => ({
    horizontal: document.documentElement.scrollWidth > innerWidth,
    vertical: document.documentElement.scrollHeight > innerHeight,
  }))).toEqual({ horizontal: false, vertical: false })

  for (const button of await page.getByRole('button').all()) {
    const bounds = await button.boundingBox()
    expect(bounds?.width).toBeGreaterThanOrEqual(44)
    expect(bounds?.height).toBeGreaterThanOrEqual(44)
  }
}

test('plays all hundred solutions and persists completion and stars', async ({ page }) => {
  test.setTimeout(300_000)
  const campaignRoutes = routes
  expect(campaignRoutes).toHaveLength(100)

  await start(page)
  for (const [index, route] of campaignRoutes.entries()) {
    await expect(moves(page, 0)).toBeVisible()
    if (index === 5) {
      await expect(page.getByRole('group', { name: 'Board' })).toHaveAccessibleDescription(
        '4 columns, 3 rows. Wall at column 2, row 2.',
      )
    }
    await pull(page, route)

    const lastLevel = index === campaignRoutes.length - 1
    const result = `Level ${index + 1} done`
    await expect(page.getByRole('heading', { name: result, exact: true })).toBeVisible()
    if (index === 11) {
      await expect(action(page, 'Next level')).toBeVisible()
      await page.reload()
      await action(page, 'Continue').click()
      await expect(page.locator('.level-label')).toHaveText('Level 13')
    } else if (!lastLevel && (index + 1) % 10 === 0) {
      // Every tenth win pays a chest; its card carries the way on.
      await action(page, 'Open the chest').click()
      await action(page, 'Next level').click()
    } else if (!lastLevel) {
      await action(page, 'Next level').click()
    }
  }
  // The last win pays a chest too; its card leads to the finale.
  await action(page, 'Open the chest').click()
  await action(page, 'Continue').click()
  await expect(page.getByRole('heading', { name: 'All 100 levels' })).toBeVisible()
  await expect(action(page, 'Pick a level')).toBeVisible()
  await expect(action(page, 'Next level')).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Stars: 300' })).toBeVisible()
  await action(page, 'Pick a level').click()
  await action(page, 'Back').click()
  await expect(page.getByRole('heading', { name: 'All 100 levels' })).toBeVisible()

  await page.reload()
  await action(page, 'Levels').click()
  // The picker shows one world of twenty levels at a time.
  for (const world of [0, 1, 2, 3, 4]) {
    await page.getByRole('tab').nth(world).click()
    await expect(page.locator('button[data-level]')).toHaveCount(20)
    for (let level = world * 20 + 1; level <= world * 20 + 20; level += 1) {
      await expect(action(page, `Level ${level}, stars: 3`)).toBeEnabled()
    }
  }
})

test('returns to the same victory after closing the level picker', async ({ page }) => {
  await start(page)
  await pull(page, routes[0])
  const victory = page.getByRole('heading', { name: 'Level 1 done' })
  const picker = action(page, 'Levels')

  await picker.click()
  await action(page, 'Back').click()
  await expect(victory).toBeVisible()
  await expect(picker).toBeFocused()
  await expect(moves(page, 1)).toBeVisible()
  await expect(page.getByRole('img', { name: 'Stars: 3' })).toBeVisible()

  await picker.click()
  await page.keyboard.press('Escape')
  await expect(victory).toBeVisible()
  await expect(picker).toBeFocused()

  await picker.click()
  await action(page, 'Level 1, stars: 3').click()
  await expect(victory).toBeHidden()
  await expect(moves(page, 0)).toBeVisible()
  await pull(page, routes[0])
  await expect(victory).toBeVisible()
})

test('unlocks the next level and starts it through the level picker', async ({ page }) => {
  await start(page)
  await action(page, 'Pause').click()
  await action(page, 'Levels').click()
  await expect(action(page, 'Level 2, locked')).toBeDisabled()
  await action(page, 'Back').click()
  await expect(action(page, 'Continue')).toBeVisible()
  await expect(action(page, 'Levels')).toBeFocused()
  await action(page, 'Levels').click()
  await action(page, 'Level 1, stars: 0').click()
  await pull(page, routes[0])
  await action(page, 'Levels').click()
  await action(page, 'Level 2, stars: 0').click()
  await expect(magnet(page, 'S1A')).toBeVisible()
  await expect(moves(page, 0)).toBeVisible()
})

test('restores the third board, marks the dead end, and accepts Undo and Restart', async ({ page }) => {
  await start(page)
  for (const route of routes.slice(0, 2)) {
    await pull(page, route)
    await action(page, 'Next level').click()
  }

  // Each pull moves a parcel one cell: both parcels step east together.
  await pull(page, 'E3B')
  const parcelA = page.locator('.game .parcel[data-parcel="A"]')
  const parcelB = page.locator('.game .parcel[data-parcel="B"]')
  await expect(parcelA).toHaveCSS('--column', '2')
  await expect(parcelB).toHaveCSS('--column', '1')
  await expect(moves(page, 1)).toBeVisible()

  await page.reload()
  await action(page, 'Continue').click()
  await expect(parcelA).toHaveCSS('--column', '2')
  await expect(parcelB).toHaveCSS('--column', '1')
  await expect(moves(page, 1)).toBeVisible()
  await action(page, 'Undo').click()
  await expect(moves(page, 0)).toBeVisible()
  await expect(parcelA).toHaveCSS('--column', '1')
  await expect(parcelB).toHaveCSS('--column', '0')

  await pull(page, blockingRoute(levels[2]).map(({ id }) => id).join(' '))
  await expect(page.getByRole('status')).toContainText('Dead end')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(action(page, 'Undo')).toHaveAttribute('data-suggested', '')
  await action(page, 'Undo').click()
  await expect(action(page, 'Undo')).not.toHaveAttribute('data-suggested')

  await action(page, 'Restart').click()
  await expect(moves(page, 0)).toBeVisible()
  await expect(action(page, 'Undo')).toBeDisabled()
})

for (const viewport of [{ width: 320, height: 480 }, { width: 568, height: 320 }]) {
  test(`fits all controls and plays level one at ${viewport.width} × ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await start(page)
    await checkFit(page)
    await pull(page, routes[0])
    await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
  })
}

test('completes levels one and two with the keyboard and visible focus', async ({ page }) => {
  await seed(page, {})
  await page.goto('/')
  await action(page, 'Play').press('Enter')

  await expect(magnet(page, 'W1A')).toBeFocused()
  await expect(magnet(page, 'W1A')).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
  await expect(action(page, 'Next level')).toBeFocused()
  await page.keyboard.press('Enter')

  const dock = magnet(page, 'S1A')
  const neutral = magnet(page, 'W1')
  await expect(dock).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(neutral).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(moves(page, 1)).toBeVisible()
  await page.keyboard.press('z')
  await expect(moves(page, 0)).toBeVisible()
  await page.keyboard.press('Space')
  await expect(moves(page, 1)).toBeVisible()
  await page.keyboard.press('r')
  await expect(moves(page, 0)).toBeVisible()

  await page.keyboard.down('Escape')
  await expect(action(page, 'Continue')).toBeVisible()
  await page.keyboard.down('Escape')
  await expect(action(page, 'Continue')).toBeVisible()
  await page.keyboard.up('Escape')
  await page.keyboard.press('Escape')
  await expect(action(page, 'Continue')).toBeHidden()
  await expect(neutral).toBeFocused()

  await page.keyboard.press('Space')
  await expect(moves(page, 1)).toBeVisible()
  await page.keyboard.press('Shift+Tab')
  await expect(dock).toBeFocused()
  await page.keyboard.press('Space')
  await expect(moves(page, 2)).toBeVisible()
  await page.keyboard.press('Space')
  await expect(page.getByRole('heading', { name: 'Level 2 done' })).toBeVisible()
})

test.describe('touch input', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 480 } })

  test('discards a touch ending outside the magnet and accepts a tap', async ({ page }) => {
    await start(page)
    const dock = magnet(page, 'W1A')
    await expect(dock).toBeVisible()
    const bounds = await dock.boundingBox()
    expect(bounds).not.toBeNull()
    if (!bounds) throw new Error('Dock is outside the viewport')

    const x = bounds.x + bounds.width / 2
    const y = bounds.y + bounds.height / 2
    const input = await page.context().newCDPSession(page)
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [{ x: x + bounds.width + 4, y }],
    })
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(moves(page, 0)).toBeVisible()

    await dock.tap()
    await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
  })
})

test.describe('animated input', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('discards a second mouse activation during the move', async ({ page }) => {
    // The toggle magnet of level 53 moves a parcel on every pull, so a second one would count.
    const results = Object.fromEntries(boards.slice(0, 52).map(({ id }) => [id, { moves: 99, stars: 1 }]))
    await page.addInitScript((results) => localStorage.setItem('parcel-pull.save',
      JSON.stringify({ version: 5, sound: false, hints: 0, results, streak: 0, coins: 0 })), results)
    await page.goto('/')
    await action(page, 'Continue').click()
    const toggle = magnet(page, 'E1T')
    await toggle.dblclick()
    await expect(moves(page, 1)).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.getAnimations().some(
      (animation) => animation.playState === 'running' && animation.effect instanceof KeyframeEffect
        && animation.effect.target?.classList.contains('parcel'),
    ))).toBe(false)
    await expect(moves(page, 1)).toBeVisible()
    await toggle.click()
    await expect(moves(page, 2)).toBeVisible()
  })
})

test.describe('Czech compact layout', () => {
  test.use({ locale: 'cs-CZ' })

  test('fits Czech actions on the first and largest boards at both minimum sizes', async ({ page }) => {
    const viewports = [{ width: 320, height: 480 }, { width: 568, height: 320 }]
    await page.setViewportSize(viewports[0])
    await page.goto('/')
    for (const viewport of viewports) {
      await page.setViewportSize(viewport)
      await checkFit(page)
    }
    for (const [index, route] of routes.slice(0, 11).entries()) {
      await pull(page, route)
      // The tenth win pays a chest, whose card carries the way on.
      if ((index + 1) % 10 === 0) await action(page, 'Otevřít truhlu').click()
      await action(page, 'Další úroveň').click()
    }
    await expect(page.locator('.level-label')).toHaveText('Úroveň 12')
    for (const viewport of [...viewports, { width: 568, height: 521 }, { width: 620, height: 540 }]) {
      await page.setViewportSize(viewport)
      await checkFit(page)
      const stage = await page.locator('.stage').boundingBox()
      const board = await page.locator('.game .board').boundingBox()
      expect(stage).not.toBeNull()
      expect(board).not.toBeNull()
      if (stage && board) expect(board.x + board.width).toBeLessThanOrEqual(stage.x + stage.width)
      // The keys never cover the board, in either hall.
      const keys = await page.locator('.keys').boundingBox()
      if (!board || !keys) throw new Error('Board and keys must be visible')
      const apart = keys.x + keys.width <= board.x || board.x + board.width <= keys.x
        || keys.y + keys.height <= board.y || board.y + board.height <= keys.y
      expect(apart).toBe(true)
    }
  })
})

const elementBoards = [
  41, 53, 65, 100,
  boards.slice(40).reduce((largest, board) => board.magnets.length > largest.magnets.length ? board : largest).id,
]

for (const { locale, resume, label } of [
  { locale: 'en-US', resume: 'Continue', label: 'Level' },
  { locale: 'cs-CZ', resume: 'Pokračovat', label: 'Úroveň' },
]) {
  test.describe(`${locale} compact layout with new board elements`, () => {
    test.use({ locale })

    test('fits boards with the crate, toggle magnets, switch and gate at both minimum sizes', async ({ page }) => {
      await page.goto('/')
      // The new player's first board is saved before the seeded profile replaces the save.
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('parcel-pull.save') ?? 'null')?.run?.level)).toBe(1)
      for (const id of elementBoards) {
        const results = Object.fromEntries(boards.slice(0, id - 1).map((board) => [board.id, { moves: 99, stars: 1 }]))
        await page.evaluate((results) => {
          localStorage.setItem('parcel-pull.save', JSON.stringify({ version: 5, sound: false, hints: 0, results, streak: 0, coins: 0 }))
        }, results)
        await page.reload()
        await action(page, resume).click()
        await expect(page.locator('.level-label')).toHaveText(`${label} ${id}`)
        for (const viewport of [{ width: 320, height: 480 }, { width: 568, height: 320 }]) {
          await page.setViewportSize(viewport)
          await checkFit(page)
        }
      }
    })
  })
}
