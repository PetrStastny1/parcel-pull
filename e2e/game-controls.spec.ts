import type { Page } from '@playwright/test'
import cs from '../src/i18n/cs.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const results = (count: number) => Object.fromEntries(Array.from({ length: count }, (_, index) => [index + 1, { moves: 99, stars: 1 }]))

function newGame(page: Page, copy: { newGame: string }) {
  return page.getByRole('button', { name: `${copy.newGame}…`, exact: true })
}

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

function dialogButton(page: Page, name: string) {
  return page.getByRole('dialog').getByRole('button', { name, exact: true })
}

function moves(page: Page) {
  return page.locator('.moves')
}

async function seed(page: Page, profile: Record<string, unknown>) {
  await page.addInitScript((saved) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('parcel-pull.profile', JSON.stringify(saved))
      sessionStorage.setItem('seeded', '1')
    }
  }, { version: 4, sound: true, hints: 0, results: {}, streak: 0, coins: 0, ...profile })
}

// Level 2: its first pull only moves the parcel, the second one delivers it and wins.
const moving = '[data-magnet="W1"]'
const delivering = '[data-magnet="S1A"]'

async function play(page: Page) {
  await seed(page, { results: results(1) })
  await page.goto('/')
  await button(page, en.continue).click()
  await expect(page.locator(moving)).toBeVisible()
}

for (const viewport of [{ width: 1366, height: 768 }, { width: 390, height: 844 }, { width: 568, height: 320 }, { width: 320, height: 480 }]) {
  test(`shows Home, Sound, Settings and Pause as 44 px icons in the top right corner at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await play(page)
    const bar = page.locator('.game-toolbar')
    const names = await bar.getByRole('button').evaluateAll((buttons) => buttons.map((item) => item.getAttribute('aria-label')))
    expect(names).toEqual([en.home, en.sound, en.settings, en.pause])
    for (const item of await bar.getByRole('button').all()) {
      const box = await item.boundingBox()
      expect(box?.width).toBeGreaterThanOrEqual(44)
      expect(box?.height).toBeGreaterThanOrEqual(44)
      await expect(item).toBeInViewport({ ratio: 1 })
    }
    const area = await bar.boundingBox()
    const board = await page.locator('.board').boundingBox()
    expect(area && board).toBeTruthy()
    if (!area || !board) return
    expect(area.y).toBeLessThanOrEqual(12)
    expect(area.x + area.width).toBeGreaterThan(viewport.width / 2 + area.width / 2)
    const apart = area.x >= board.x + board.width || board.x >= area.x + area.width ||
      area.y >= board.y + board.height || board.y >= area.y + area.height
    expect(apart).toBe(true)
  })
}

test('goes home at once from an untouched board and asks first once a move is made', async ({ page }) => {
  await seed(page, { streak: 4, results: results(3) })
  await page.goto('/')
  await button(page, en.continue).click()
  await expect(moves(page)).toHaveText('Moves: 0')
  await button(page, en.home).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(button(page, en.continue)).toBeFocused()

  await button(page, en.continue).click()
  await page.locator('.magnet').first().click()
  await expect(moves(page)).toHaveText('Moves: 1')
  await button(page, en.home).click()
  const confirm = page.getByRole('dialog', { name: en.leaveLevel })
  await expect(confirm).toContainText(en.leaveDetail)
  await expect(dialogButton(page, en.stay)).toBeFocused()
  await expect(confirm.locator('.dialog-close')).toBeVisible()
  await dialogButton(page, en.stay).click()
  await expect(confirm).toBeHidden()
  await expect(moves(page)).toHaveText('Moves: 1')
  await expect(button(page, en.home)).toBeFocused()

  await button(page, en.home).click()
  await dialogButton(page, en.leave).click()
  await expect(page.locator('.title-screen')).toBeVisible()
  await expect(page.locator('.title-streak dd')).toHaveText('0')
  await button(page, en.continue).click()
  await expect(moves(page)).toHaveText('Moves: 0')
})

test('leaves through the keyboard: Tab to Home, Enter, Escape stays and Enter on Leave goes home', async ({ page }) => {
  await play(page)
  await page.locator(moving).focus()
  await page.keyboard.press('Enter')
  await expect(moves(page)).toHaveText('Moves: 1')
  const home = button(page, en.home)
  for (let step = 0; step < 12 && !(await home.evaluate((element) => element === document.activeElement)); step++) {
    await page.keyboard.press('Tab')
  }
  await expect(home).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: en.leaveLevel })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(home).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(dialogButton(page, en.leave)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(button(page, en.continue)).toBeFocused()
})

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('leaves the board by tapping Home and Leave', async ({ page }) => {
    await play(page)
    await page.locator(moving).tap()
    await expect(moves(page)).toHaveText('Moves: 1')
    await button(page, en.home).tap()
    await dialogButton(page, en.leave).tap()
    await expect(button(page, en.continue)).toBeVisible()
  })
})

test('pauses for settings, turns the sound off and returns to the same board', async ({ page }) => {
  await play(page)
  await page.locator(moving).click()
  await expect(moves(page)).toHaveText('Moves: 1')
  await button(page, en.settings).click()
  const settings = page.getByRole('dialog', { name: en.settings })
  await expect(settings).toBeVisible()
  await expect(settings.locator('.dialog-back')).toHaveCount(0)
  const sounds = settings.getByRole('switch', { name: en.sounds })
  await expect(sounds).toBeChecked()
  await sounds.click()
  await settings.locator('.dialog-close').click()
  await expect(settings).toBeHidden()
  await expect(button(page, en.settings)).toBeFocused()
  // Music is still on, so the bar's speaker stays on while the effects are off.
  await expect(button(page, en.sound)).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => localStorage.getItem('parcel-pull.progress.sound'))).toBe('false')
  expect(await page.evaluate(() => localStorage.getItem('parcel-pull.progress.music'))).toBeNull()
  await expect(moves(page)).toHaveText('Moves: 1')
  await button(page, en.undo).click()
  await expect(moves(page)).toHaveText('Moves: 0')

  await button(page, en.settings).click()
  await page.keyboard.press('Escape')
  await expect(settings).toBeHidden()
  await expect(button(page, en.settings)).toBeFocused()
  await page.locator(moving).click()
  await expect(moves(page)).toHaveText('Moves: 1')
})

test('switches the sound from the bar and changes its icon', async ({ page }) => {
  await play(page)
  const sound = button(page, en.sound)
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await expect(sound.locator('[data-icon="soundOn"]')).toHaveCount(1)
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await expect(sound.locator('[data-icon="soundOff"]')).toHaveCount(1)
  await page.reload()
  await button(page, en.continue).click()
  // The title has its own Sound and Settings, so the board must be in play before the bar is used.
  await expect(page.locator('.board :focus')).toHaveCount(1)
  await expect(button(page, en.sound)).toHaveAttribute('aria-pressed', 'false')
  await button(page, en.settings).click()
  await expect(page.getByRole('switch', { name: en.sounds })).not.toBeChecked()
  await expect(page.getByRole('switch', { name: en.music })).not.toBeChecked()
  await page.getByRole('switch', { name: en.music }).click()
  await page.keyboard.press('Escape')
  await expect(button(page, en.sound)).toHaveAttribute('aria-pressed', 'true')
  await button(page, en.sound).click()
  expect(await page.evaluate(() => [localStorage.getItem('parcel-pull.progress.sound'), localStorage.getItem('parcel-pull.progress.music')]))
    .toEqual(['false', 'false'])
})

test('offers settings from the title with music, sounds and the language but no vibration on a desktop', async ({ page }) => {
  await page.goto('/')
  await button(page, en.settings).click()
  const settings = page.getByRole('dialog', { name: en.settings })
  await expect(settings.getByRole('switch')).toHaveCount(3)
  await expect(settings.getByRole('switch', { name: en.music })).toBeChecked()
  await expect(settings.getByRole('switch', { name: en.sounds })).toBeChecked()
  await expect(settings.getByRole('group', { name: en.language })).toBeVisible()
  await settings.getByRole('button', { name: cs.languageCzech }).click()
  const translated = page.getByRole('dialog', { name: cs.settings })
  await expect(translated.getByRole('switch', { name: cs.sounds })).toBeVisible()
  await translated.locator('.dialog-close').click()
  await expect(button(page, cs.settings)).toBeFocused()
})

test.describe('vibration', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' })

  const recordBuzzes = (page: Page) => page.addInitScript(() => {
    const calls: unknown[] = []
    Object.defineProperty(window, '__buzzes', { value: calls })
    Object.defineProperty(navigator, 'vibrate', {
      value: (pattern: unknown) => {
        calls.push(pattern)
        return true
      },
    })
  })
  const buzzes = (page: Page) => page.evaluate(() => (window as unknown as { __buzzes: unknown[] }).__buzzes)

  test('stays still on a plain move and buzzes briefly on a delivery and a win', async ({ page }) => {
    await recordBuzzes(page)
    await play(page)
    await page.locator(moving).tap()
    await expect(moves(page)).toHaveText('Moves: 1')
    // The magnet takes input again once the move animation ends.
    await expect(async () => {
      await page.locator(delivering).tap()
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 300 })
    }).toPass()
    await expect.poll(() => buzzes(page)).toEqual([15, [15, 60, 15]])
  })

  test('stops buzzing once the switch is off', async ({ page }) => {
    await recordBuzzes(page)
    await play(page)
    await page.locator(moving).tap()
    await expect(moves(page)).toHaveText('Moves: 1')
    // Settings wait for the move animation to end, like Pause.
    await expect(async () => {
      await button(page, en.settings).tap()
      await expect(page.getByRole('dialog', { name: en.settings })).toBeVisible({ timeout: 300 })
    }).toPass()
    const vibration = page.getByRole('switch', { name: en.vibration })
    await expect(vibration).toBeChecked()
    await vibration.click()
    await dialogButton(page, en.close).first().tap()
    await page.locator(delivering).tap()
    await expect(page.getByRole('dialog')).toBeVisible()
    expect(await buzzes(page)).toEqual([])
  })

  test('hides the switch where the browser cannot vibrate', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'vibrate', { value: undefined })
    })
    await page.goto('/')
    await button(page, en.settings).tap()
    await expect(page.getByRole('switch', { name: en.vibration })).toHaveCount(0)
  })
})

test('puts a cross on the hint window and keeps the rule to the first five levels', async ({ page }) => {
  await seed(page, { hints: 1, results: results(5) })
  await page.goto('/')
  await button(page, en.levels).click()
  await page.locator('[data-level="5"]').click()
  await expect(page.locator('.objective')).toBeVisible()
  await button(page, en.hint).click()
  const hint = page.getByRole('dialog', { name: en.hint })
  await hint.locator('.dialog-close').click()
  await expect(hint).toBeHidden()
  await button(page, en.home).click()
  await button(page, en.levels).click()
  await page.locator('[data-level="6"]').click()
  await expect(page.locator('.objective')).toBeHidden()
  await expect(page.locator('.game-actions').getByRole('button')).toHaveText([en.undo, en.restart, en.hint])
})

for (const viewport of [{ width: 568, height: 320 }, { width: 320, height: 480 }, { width: 640, height: 360 }]) {
  test(`keeps Undo, Restart and Hint inside a ${viewport.width}×${viewport.height} window on a level with hints`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await seed(page, { hints: 1, results: results(9) })
    await page.goto('/')
    await button(page, en.levels).click()
    await page.locator('[data-level="10"]').click()
    for (const name of [en.undo, en.restart, en.hint]) await expect(button(page, name)).toBeInViewport({ ratio: 1 })
    for (const name of [en.home, en.sound, en.settings, en.pause]) await expect(button(page, name)).toBeInViewport({ ratio: 1 })
  })
}

test('offers only Play before anything is finished', async ({ page }) => {
  await page.goto('/')
  await expect(button(page, en.play)).toBeVisible()
  await expect(button(page, en.newGame)).toHaveCount(0)
})

test('starts a new game after confirming, keeping coins and settings', async ({ page }) => {
  await seed(page, { results: results(3), streak: 2, coins: 100, hints: 1 })
  await page.addInitScript(() => localStorage.setItem('parcel-pull.progress.music', 'false'))
  await page.goto('/')
  await expect(button(page, en.continue)).toBeVisible()
  await button(page, en.settings).click()
  await newGame(page, en).click()
  const confirm = page.getByRole('dialog', { name: en.newGameTitle })
  await expect(confirm).toContainText(en.newGameDetail)
  await expect(dialogButton(page, en.cancel)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(confirm).toHaveCount(0)
  await expect(page.getByRole('dialog', { name: en.settings })).toBeVisible()
  await expect(newGame(page, en)).toBeFocused()
  await newGame(page, en).click()
  await dialogButton(page, en.cancel).click()
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('parcel-pull.save') ?? '{}').results))).toHaveLength(3)
  await newGame(page, en).click()
  await dialogButton(page, en.startOver).click()
  await expect(page.locator('.level-label')).toHaveText('Level 1')
  await expect(page.locator('[data-magnet="W1A"]')).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('parcel-pull.save') ?? '{}'))
  expect(saved).toMatchObject({ results: {}, streak: 0, coins: 100, hints: 1, run: { level: 1 } })
  expect(await page.evaluate(() => localStorage.getItem('parcel-pull.progress.music'))).toBe('false')
  await button(page, en.home).click()
  await expect(page.locator('.title-progress')).toContainText('0 / ')
  await expect(page.locator('.title-coins dd')).toHaveText('100')
})

test('asks for a new game in Czech', async ({ page }) => {
  await seed(page, { results: results(1) })
  await page.addInitScript(() => localStorage.setItem('parcel-pull.progress.language', 'cs'))
  await page.goto('/')
  await button(page, cs.settings).click()
  await newGame(page, cs).click()
  await expect(page.getByRole('dialog', { name: cs.newGameTitle })).toContainText(cs.newGameDetail)
  await expect(dialogButton(page, cs.cancel)).toBeVisible()
  await expect(dialogButton(page, cs.startOver)).toBeVisible()
})

for (const viewport of [{ width: 1366, height: 768 }, { width: 390, height: 844 }, { width: 568, height: 320 }, { width: 320, height: 480 }]) {
  test(`mutes music and sounds from the title speaker and keeps the choice at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    const speaker = button(page, en.sound)
    await expect(speaker).toBeInViewport({ ratio: 1 })
    const box = await speaker.boundingBox()
    expect(box).toBeTruthy()
    if (!box) return
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.y).toBeLessThanOrEqual(24)
    expect(box.x < 24 || box.x + box.width > viewport.width - 24).toBe(true)
    // It sits in a corner without covering the scene, the logo, a progress tile or an action.
    expect(await speaker.evaluate((element) => {
      const own = element.getBoundingClientRect()
      return [...document.querySelectorAll('.title-scene, .title-logo, .title-progress > div, .title-actions button')].filter((part) => {
        const other = part.getBoundingClientRect()
        return own.right > other.left && own.left < other.right && own.bottom > other.top && own.top < other.bottom
      }).length
    })).toBe(0)
    await expect(speaker).toHaveAttribute('aria-pressed', 'true')
    await expect(speaker.locator('[data-icon="soundOn"]')).toHaveCount(1)
    await speaker.click()
    await expect(speaker).toHaveAttribute('aria-pressed', 'false')
    await expect(speaker.locator('[data-icon="soundOff"]')).toHaveCount(1)
    expect(await page.evaluate(() => [localStorage.getItem('parcel-pull.progress.sound'), localStorage.getItem('parcel-pull.progress.music')]))
      .toEqual(['false', 'false'])
    await page.reload()
    await expect(speaker).toHaveAttribute('aria-pressed', 'false')
    await button(page, en.settings).click()
    await expect(page.getByRole('switch', { name: en.music })).not.toBeChecked()
    await expect(page.getByRole('switch', { name: en.sounds })).not.toBeChecked()
    await page.getByRole('switch', { name: en.music }).click()
    await page.keyboard.press('Escape')
    await expect(speaker).toHaveAttribute('aria-pressed', 'true')
    await speaker.click()
    await speaker.click()
    expect(await page.evaluate(() => [localStorage.getItem('parcel-pull.progress.sound'), localStorage.getItem('parcel-pull.progress.music')]))
      .toEqual(['true', 'true'])
  })
}

for (const viewport of [{ width: 568, height: 320 }, { width: 320, height: 480 }]) {
  test(`fits Continue, Levels and Settings without scrolling at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await seed(page, { results: results(1) })
    await page.goto('/')
    for (const name of [en.continue, en.levels, en.settings]) {
      await expect(button(page, name)).toBeInViewport({ ratio: 1 })
      expect((await button(page, name).boundingBox())?.height).toBeGreaterThanOrEqual(44)
    }
    expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)).toBe(false)
  })
}
