import type { Page } from '@playwright/test'
import { isRepelling, pull } from '../src/game/logic/game.ts'
import type { Level, Magnet, State } from '../src/game/logic/game.ts'
import { levels } from '../src/levels/index.ts'
import cs from '../src/i18n/cs.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'
import { blockingRoute, distances, hintedMagnet, shortestRouteTo, solvable } from './routes.ts'

const crateLevel = levels[40]
const toggleLevel = levels[20]
const gateLevel = levels[60]
const fullLevel = levels.find(({ initial }) => [initial.A, initial.B, initial.C].every((cell) => cell >= 0))!
const progressKey = 'parcel-pull.campaign'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

function holdsSwitch(level: Level, state: State) {
  return [state.A, state.B, state.C, state.crate].includes(level.gate!.switch)
}

function cellOf(level: Level, index: number) {
  return { column: String(index % level.width + 1), row: String(Math.floor(index / level.width) + 1) }
}

// The board places its pieces from zero, the reader's text counts from one.
function slotOf(level: Level, index: number) {
  return { column: String(index % level.width), row: String(Math.floor(index / level.width)) }
}

function action(page: Page, name: string | RegExp) {
  return page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name })
}

function magnet(page: Page, id: string) {
  return page.locator(`.game button[data-magnet="${id}"]`)
}

async function play(page: Page, route: readonly Magnet[]) {
  for (const { id } of route) await magnet(page, id).click()
}

function moves(page: Page, count: number) {
  return expect(page.locator('.moves-count')).toHaveText(String(count))
}

// Saved wins before `level` make it the first unfinished board, so Continue opens it.
type Opening = { hints?: number; copy?: typeof en }

async function openLevel(page: Page, level: Level, { hints = 0, copy = en }: Opening = {}) {
  const results = Object.fromEntries(levels.slice(0, level.id - 1).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
  await page.addInitScript(({ key, saved }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(saved))
  }, { key: progressKey, saved: { version: 3, sound: false, hints, results } })
  await page.goto('/')
  await action(page, copy.continue).click()
  await expect(page.locator('.level-label')).toHaveText(copy.level.replace('{count}', String(level.id)))
}

async function expectCrateAt(page: Page, level: Level, index: number) {
  const { column, row } = slotOf(level, index)
  const crate = page.locator('.game .crate')
  await expect(crate).toHaveCSS('--column', column)
  await expect(crate).toHaveCSS('--row', row)
}

test.describe('crate', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('stands on its cell and moves with the parcel animation on a move and on Undo', async ({ page }) => {
    await page.addInitScript(() => {
      const animate = Element.prototype.animate
      const log: string[] = []
      Object.assign(window, { __animations: log })
      Element.prototype.animate = function (keyframes, options) {
        const animation = animate.call(this, keyframes, options)
        if (this.matches('.crate, .parcel')) log.push(`${this.classList[0]}:${animation.effect?.getTiming().duration}`)
        return animation
      }
    })
    await openLevel(page, crateLevel)
    const start = crateLevel.initial.crate!
    await expectCrateAt(page, crateLevel, start)

    const route = shortestRouteTo(crateLevel, (state) => state.crate !== start)
    await play(page, route)
    await moves(page, route.length)
    const moved = route.reduce<State>((state, step) => pull(crateLevel, state, step), crateLevel.initial)
    await expectCrateAt(page, crateLevel, moved.crate!)
    const log = () => page.evaluate(() => (window as unknown as { __animations: string[] }).__animations)
    await expect.poll(async () => (await log()).some((entry) => entry.startsWith('crate:'))).toBe(true)

    await page.evaluate(() => { (window as unknown as { __animations: string[] }).__animations.length = 0 })
    await expect.poll(() => page.locator('.game .crate').evaluate((crate) => crate.getAnimations().length)).toBe(0)
    await action(page, en.undo).click()
    await moves(page, route.length - 1)
    await expect.poll(log).toContain('crate:120')
    const parcelUndo = (await log()).filter((entry) => entry.startsWith('parcel'))
    for (const entry of parcelUndo) expect(entry).toMatch(/:120$/)
  })
})

test('moves the crate at once with reduced motion and keeps it distinct from walls, cells and parcels', async ({ page }) => {
  await openLevel(page, crateLevel)
  const start = crateLevel.initial.crate!
  const route = shortestRouteTo(crateLevel, (state) => state.crate !== start)
  const moved = route.reduce<State>((state, step) => pull(crateLevel, state, step), crateLevel.initial)
  await play(page, route)
  await expectCrateAt(page, crateLevel, moved.crate!)
  expect(await page.locator('.game .crate').evaluate((crate) => crate.getAnimations().length)).toBe(0)

  const source = (selector: string) => page.locator(`.game ${selector} img`).first().getAttribute('src')
  expect(await source('.crate')).toMatch(/crate/)
  expect(await source('.parcel')).not.toMatch(/crate|wall/)
  await expect(page.locator('.game .cell:not(.wall, .gate, .switch) img')).toHaveCount(0)
})

test('shows wall and crate patterns that differ on a board with both', async ({ page }) => {
  const level = levels.find((candidate) => candidate.initial.crate !== undefined && candidate.walls.size > 0)!
  await openLevel(page, level)
  const source = (selector: string) => page.locator(`.game ${selector} img`).first().getAttribute('src')
  expect(await source('.wall')).toMatch(/wall/)
  expect(await source('.crate')).toMatch(/crate/)
  expect(await source('.wall')).not.toBe(await source('.crate'))
})

test('turns the toggle magnet arrow with its polarity after a move, Undo and Restart', async ({ page }) => {
  await openLevel(page, toggleLevel)
  const toggle = toggleLevel.magnets.find((candidate) => candidate.toggle !== undefined)!
  const button = magnet(page, toggle.id)
  const lit = (way: 'pull' | 'push') => expect.poll(() => button.locator(`b[data-way="${way}"]`)
    .evaluate((element) => getComputedStyle(element).boxShadow !== 'none')).toBe(true)

  await expect(button).toHaveClass(/\btoggle\b/)
  await expect(button).toHaveAttribute('data-polarity', 'pull')
  await lit('pull')

  expect(isRepelling(pull(toggleLevel, toggleLevel.initial, toggle), toggle)).toBe(true)
  await button.click()
  await moves(page, 1)
  await expect(button).toHaveAttribute('data-polarity', 'push')
  await lit('push')

  await action(page, en.undo).click()
  await moves(page, 0)
  await expect(button).toHaveAttribute('data-polarity', 'pull')
  await lit('pull')

  await button.click()
  await lit('push')
  await action(page, en.restart).click()
  await moves(page, 0)
  await expect(button).toHaveAttribute('data-polarity', 'pull')
  await lit('pull')
})

test('marks the toggle magnet with both arrows, unlike a neutral magnet on the same board', async ({ page }) => {
  const level = levels.find((candidate) => candidate.magnets.some((entry) => entry.toggle !== undefined) &&
    candidate.magnets.some((entry) => entry.toggle === undefined && entry.parcel === undefined))!
  await openLevel(page, level)
  await expect(page.locator('.game .magnet.toggle').first().locator('b[data-way]')).toHaveCount(2)
  await expect(page.locator('.game .magnet:not(.dock):not(.toggle)').first().locator('b[data-way]')).toHaveCount(0)
})

test('shows the gate state for the next move after a move, Undo and Restart', async ({ page }) => {
  const level = levels.find((candidate) => candidate.gate && candidate.walls.size > 0)!
  await openLevel(page, level)
  const { cell: gateIndex, switch: switchIndex } = level.gate!
  const gate = page.locator('.game .cell.gate')
  const plate = page.locator('.game .cell.switch')
  await expect(gate).toHaveCSS('--column', slotOf(level, gateIndex).column)
  await expect(plate).toHaveCSS('--column', slotOf(level, switchIndex).column)
  await expect(gate).toHaveAttribute('data-open', 'false')

  const shown = (selector: string) => page.locator(selector).evaluate((element) => getComputedStyle(element).opacity)
  expect(await shown('.cell.gate .closed')).toBe('1')
  expect(await shown('.cell.gate .opened')).toBe('0')

  const opening = shortestRouteTo(level, (state) => holdsSwitch(level, state))
  await play(page, opening)
  await expect(gate).toHaveAttribute('data-open', 'true')
  await expect.poll(() => shown('.cell.gate .opened')).toBe('1')
  expect(await shown('.cell.gate .closed')).toBe('0')

  await action(page, en.undo).click()
  await expect(gate).toHaveAttribute('data-open', 'false')
  await play(page, opening)
  await expect(gate).toHaveAttribute('data-open', 'true')
  await action(page, en.restart).click()
  await expect(gate).toHaveAttribute('data-open', 'false')
})

for (const { locale, copy } of [{ locale: 'en-US', copy: en }, { locale: 'cs-CZ', copy: cs }]) {
  test.describe(`${locale} screen reader`, () => {
    test.use({ locale })

    const text = (key: keyof typeof en, values: Record<string, string | number> = {}) =>
      copy[key].replaceAll(/\{([a-z]+)\}/gi, (_, name: string) => String(values[name]))

    test('names docks and parcels by their color and symbol instead of a letter', async ({ page }) => {
      const level = fullLevel
      await openLevel(page, level, { copy })
      const sides = { N: 'north', E: 'east', S: 'south', W: 'west' } as const
      for (const { id, side, index, parcel } of level.magnets) {
        if (!parcel) continue
        await expect(magnet(page, id)).toHaveAttribute('aria-label', text('dock', {
          dock: copy[`dock${parcel}`], side: copy[sides[side]], index: index + 1,
        }))
      }
      const status = page.locator('.game [role="status"]')
      for (const parcel of ['A', 'B', 'C'] as const) {
        await expect(status).toContainText(text('parcelPosition', { parcel: copy[`parcel${parcel}`], ...cellOf(level, level.initial[parcel]) }))
      }
    })

    test('describes the crate position and announces its move', async ({ page }) => {
      await openLevel(page, crateLevel, { copy })
      const status = page.locator('.game [role="status"]')
      await expect(status).toContainText(text('cratePosition', cellOf(crateLevel, crateLevel.initial.crate!)))
      const route = shortestRouteTo(crateLevel, (state) => state.crate !== crateLevel.initial.crate)
      await play(page, route)
      const moved = route.reduce<State>((state, step) => pull(crateLevel, state, step), crateLevel.initial)
      await expect(status).toContainText(text('crateMoved'))
      await expect(status).toContainText(text('cratePosition', cellOf(crateLevel, moved.crate!)))
    })

    test('describes the switch and gate and announces the gate opening', async ({ page }) => {
      await openLevel(page, gateLevel, { copy })
      const status = page.locator('.game [role="status"]')
      const { cell, switch: plate } = gateLevel.gate!
      await expect(page.locator('#board-layout')).toContainText(
        `${text('switchPosition', cellOf(gateLevel, plate))} ${text('gatePosition', cellOf(gateLevel, cell))}`,
      )
      await expect(status).toContainText(text('gateIsClosed'))
      await play(page, shortestRouteTo(gateLevel, (state) => holdsSwitch(gateLevel, state)))
      await expect(status).toContainText(text('gateOpened'))
      await expect(status).toContainText(text('gateIsOpen'))
      await action(page, copy.undo).click()
      await expect(status).toContainText(text('gateIsClosed'))
    })

    test('announces the gate closing when the switch is left', async ({ page }) => {
      const level = levels.find((candidate) => candidate.gate && candidate.initial.crate === undefined &&
        candidate.initial.polarity === undefined && candidate.id > gateLevel.id)!
      const route = shortestRouteTo(level, (state, previous) => holdsSwitch(level, previous) && !holdsSwitch(level, state) &&
        solvable(distances(level), state))
      await openLevel(page, level, { copy })
      await play(page, route)
      await expect(page.locator('.game [role="status"]')).toContainText(text('gateClosed'))
      await expect(page.locator('.game .cell.gate')).toHaveAttribute('data-open', 'false')
    })

    test('names the toggle magnet polarity', async ({ page }) => {
      await openLevel(page, toggleLevel, { copy })
      const toggle = toggleLevel.magnets.find((candidate) => candidate.toggle !== undefined)!
      const side = text(({ N: 'north', E: 'east', S: 'south', W: 'west' } as const)[toggle.side])
      const values = { side, index: toggle.index + 1 }
      await expect(magnet(page, toggle.id)).toHaveAccessibleName(text('toggleMagnetPulling', values))
      await magnet(page, toggle.id).click()
      await expect(magnet(page, toggle.id)).toHaveAccessibleName(text('toggleMagnetPushing', values))
    })
  })
}

test('unlocks level 41 for a player who won levels 1-40 before the update', async ({ page }) => {
  await openLevel(page, crateLevel)
  await action(page, en.pause).click()
  await action(page, en.levels).click()
  await expect(action(page, 'Level 41, stars: 0')).toBeEnabled()
  await expect(action(page, 'Level 42, locked')).toBeDisabled()
})

test('restores the crate, toggle polarity and Undo history after a reload', async ({ page }) => {
  const level = levels.find((candidate) => candidate.initial.crate !== undefined && candidate.initial.polarity !== undefined)!
  await openLevel(page, level)
  const table = distances(level)
  const route = shortestRouteTo(level, (state) => state.crate !== level.initial.crate && state.polarity !== 0 &&
    solvable(table, state))
  const states = route.reduce<State[]>((visited, step) => [...visited, pull(level, visited.at(-1)!, step)], [level.initial])
  await play(page, route)
  await moves(page, route.length)

  await page.reload()
  await action(page, en.continue).click()
  for (let step = route.length; step >= 0; step--) {
    const state = states[step]
    await moves(page, step)
    await expectCrateAt(page, level, state.crate!)
    for (const toggle of level.magnets.filter((candidate) => candidate.toggle !== undefined)) {
      const repelling = isRepelling(state, toggle)
      const button = magnet(page, toggle.id)
      await expect(button).toHaveAttribute('data-polarity', repelling ? 'push' : 'pull')
      await expect.poll(() => button.locator(`b[data-way="${repelling ? 'push' : 'pull'}"]`)
        .evaluate((element) => getComputedStyle(element).boxShadow !== 'none')).toBe(true)
    }
    for (const parcel of ['A', 'B', 'C'] as const) {
      if (state[parcel] < 0) continue
      await expect(page.locator(`.game .parcel[data-parcel="${parcel}"]`)).toHaveCSS('--column', slotOf(level, state[parcel]).column)
    }
    if (step > 0) await action(page, en.undo).click()
  }
  await expect(action(page, en.undo)).toBeDisabled()
})

// The teaching boards cannot block, so later boards stand in.
for (const { feature, level } of [
  { feature: 'crate', level: levels[45] },
  { feature: 'toggle magnet', level: levels[21] },
  { feature: 'switch and gate', level: levels[61] },
]) {
  test.describe(`${feature} board ${level.id}`, () => {
    test('recommends a hinted magnet that brings the board one move closer', async ({ page }) => {
      await openLevel(page, level, { hints: 1 })
      await page.locator('.act-hint').click()
      await action(page, /^Use a hint/).click()
      await expect(page.locator('.game .magnet.hint-magnet')).toHaveAttribute('data-magnet', hintedMagnet(level).id)
      await magnet(page, hintedMagnet(level).id).click()
      await moves(page, 1)
    })

    test('marks Undo in a dead end without a window and recovers with it', async ({ page }) => {
      await openLevel(page, level, { hints: 1 })
      await expect(page.locator('.act-hint')).toBeEnabled()
      const route = blockingRoute(level)
      await play(page, route)
      await expect(page.getByRole('status')).toContainText(en.deadEnd)
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(action(page, en.undo)).toHaveAttribute('data-suggested', '')
      await action(page, en.undo).click()
      await expect(action(page, en.undo)).not.toHaveAttribute('data-suggested')
      await expect(page.locator('.act-hint')).toBeEnabled()
      await moves(page, route.length - 1)
    })
  })
}

test.describe('focus on entering a board', () => {
  for (const level of [crateLevel, toggleLevel, gateLevel]) {
    test(`keeps the focus ring off the first magnet after a click on level ${level.id}`, async ({ page }) => {
      await openLevel(page, level)
      const first = page.locator('.game .board .magnet').first()
      await expect(first).toBeFocused()
      expect(await first.evaluate((element) => element.matches(':focus-visible'))).toBe(false)
      await expect(first).toHaveCSS('outline-style', 'none')
    })
  }

  test('shows the focus ring after entering with the keyboard', async ({ page }) => {
    const results = Object.fromEntries(levels.slice(0, 40).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
    await page.addInitScript(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)),
      { key: progressKey, saved: { version: 3, sound: false, hints: 0, results } })
    await page.goto('/')
    await expect(action(page, en.continue)).toBeFocused()
    await page.keyboard.press('Enter')
    const first = page.locator('.game .board .magnet').first()
    await expect(first).toBeFocused()
    expect(await first.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
  })
})

for (const viewport of [{ width: 320, height: 480 }, { width: 568, height: 320 }]) {
  test.describe(`level picker at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport })

    test('opens on the next level to play and marks locked levels with a lock', async ({ page }) => {
      await openLevel(page, crateLevel)
      await action(page, en.pause).click()
      await action(page, en.levels).click()
      const upcoming = page.locator('[data-level="41"]')
      await expect(upcoming).toBeFocused()
      await expect(upcoming).toBeInViewport({ ratio: 1 })
      await expect(upcoming).toHaveAttribute('aria-current', 'step')
      await expect(page.locator('[aria-current]')).toHaveCount(1)
      await expect(action(page, en.back)).toBeInViewport({ ratio: 1 })

      const locked = page.locator('[data-level="42"]')
      await expect(locked.locator('svg')).toHaveCount(1)
      await expect(locked.locator('.rating')).toHaveCount(0)
    })
  })
}

test('hides the focus ring on a dialog heading that only takes focus programmatically', async ({ page }) => {
  const results = Object.fromEntries(levels.slice(0, 40).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
  await page.addInitScript(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)),
    { key: progressKey, saved: { version: 3, sound: false, hints: 0, results } })
  let release: () => void = () => undefined
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route(/\/src\/levels\/distances\/41\.json/, async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/')
  await expect(action(page, en.continue)).toBeFocused()
  await page.keyboard.press('Enter')
  const heading = page.getByRole('heading', { name: en.levelLoading })
  await expect(heading).toBeFocused()
  expect(await heading.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
  await expect(heading).toHaveCSS('outline-style', 'none')
  release()
  await expect(page.locator('.level-label')).toHaveText('Level 41')
})

test('marks the next level apart from the keyboard focus ring in the level picker', async ({ page }) => {
  const results = Object.fromEntries(levels.slice(0, 40).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
  await page.addInitScript(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)),
    { key: progressKey, saved: { version: 3, sound: false, hints: 0, results } })
  await page.goto('/')
  await expect(action(page, en.continue)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(action(page, en.settings)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(action(page, en.levels)).toBeFocused()
  await page.keyboard.press('Enter')
  const upcoming = page.locator('[data-level="41"]')
  await expect(upcoming).toBeFocused()
  await expect(upcoming).toHaveAttribute('aria-current', 'step')
  expect(await upcoming.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
  await page.keyboard.press('Shift+Tab')
  await expect(upcoming).not.toBeFocused()
  await expect(upcoming).toHaveAttribute('aria-current', 'step')
  expect(await upcoming.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('none')
})

test('draws an arrow on every magnet that points at the board', async ({ page }) => {
  await openLevel(page, fullLevel)
  const board = await page.locator('.game .board-glass').boundingBox()
  expect(board).toBeTruthy()
  for (const { id, side } of fullLevel.magnets) {
    const button = magnet(page, id)
    await expect(button).toHaveAttribute('data-side', side)
    const arrow = await button.locator('.magnet-arrow').boundingBox()
    const cell = await button.boundingBox()
    expect(arrow && cell && board).toBeTruthy()
    if (!arrow || !cell || !board) continue
    expect(Math.min(arrow.width, arrow.height)).toBeGreaterThan(8)
    // The arrow's centre sits on the magnet's own button.
    const centre = { x: arrow.x + arrow.width / 2, y: arrow.y + arrow.height / 2 }
    expect(centre.x).toBeGreaterThanOrEqual(cell.x)
    expect(centre.x).toBeLessThanOrEqual(cell.x + cell.width)
    expect(centre.y).toBeGreaterThanOrEqual(cell.y)
    expect(centre.y).toBeLessThanOrEqual(cell.y + cell.height)
  }
})

test('pairs parcels and docks by color alone, with no symbol', async ({ page }) => {
  await openLevel(page, fullLevel)
  await expect(page.locator('.game .parcel-symbol')).toHaveCount(0)
  const pictures = new Set<string>()
  for (const parcel of ['A', 'B', 'C'] as const) {
    await expect(page.locator(`.game .dock[data-parcel="${parcel}"]`)).toHaveCount(1)
    pictures.add(await page.locator(`.game .parcel[data-parcel="${parcel}"] img`).getAttribute('src') ?? '')
  }
  expect(pictures.size).toBe(3)
})

test('turns the toggle magnet arrow into the other way when it pushes', async ({ page }) => {
  await openLevel(page, toggleLevel)
  const toggle = toggleLevel.magnets.find((candidate) => candidate.toggle !== undefined)!
  const button = magnet(page, toggle.id)
  const lit = (way: 'pull' | 'push') => expect.poll(() => button.locator(`b[data-way="${way}"]`)
    .evaluate((element) => getComputedStyle(element).boxShadow !== 'none')).toBe(true)
  await lit('pull')
  await button.click()
  await moves(page, 1)
  await lit('push')
})

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test.describe(`dotted ride, motion ${reducedMotion}`, () => {
    test.use({ reducedMotion })

    test('follows the board after a move, Undo and Restart under a resting pointer', async ({ page }) => {
      await openLevel(page, toggleLevel)
      const toggle = magnet(page, toggleLevel.magnets.find((candidate) => candidate.toggle !== undefined)!.id)
      const dots = () => page.locator('.game .route').evaluate((route) => route.innerHTML)
      await toggle.hover()
      const pulling = await dots()
      expect(pulling).not.toBe('')
      await toggle.click()
      await moves(page, 1)
      await expect.poll(dots).not.toBe(pulling)
      const pushing = await dots()
      // Coming back to the magnet draws the same dots.
      await page.mouse.move(2, 2)
      await toggle.hover()
      expect(await dots()).toBe(pushing)

      await page.keyboard.press('z')
      await moves(page, 0)
      await expect.poll(dots).toBe(pulling)
      await expect(toggle).toBeEnabled()
      await expect(async () => {
        await toggle.click()
        await moves(page, 1)
      }).toPass()
      await expect.poll(dots).toBe(pushing)
      await expect(async () => {
        await page.keyboard.press('r')
        await expect(page.locator('.moves-count')).toHaveText('0', { timeout: 500 })
      }).toPass()
      await expect.poll(dots).toBe(pulling)
    })
  })
}

for (const { locale, copy, dock, parcel } of [
  { locale: 'en-US', copy: en, dock: ['Circle dock', 'Triangle dock', 'Diamond dock'], parcel: ['Blue circle parcel', 'Orange triangle parcel', 'Green diamond parcel'] },
  { locale: 'cs-CZ', copy: cs, dock: ['Dok s kruhem', 'Dok s trojúhelníkem', 'Dok s kosočtvercem'], parcel: ['Modrá zásilka s kruhem', 'Oranžová zásilka s trojúhelníkem', 'Zelená zásilka s kosočtvercem'] },
]) {
  test.describe(`${locale} names of the glass look`, () => {
    test.use({ locale })

    test('say the color and the symbol on screen', async ({ page }) => {
      await openLevel(page, fullLevel, { copy })
      for (const [index, kind] of (['A', 'B', 'C'] as const).entries()) {
        await expect(page.locator(`.dock[data-parcel="${kind}"]`)).toHaveAccessibleName(new RegExp(`^${dock[index]}, `))
        await expect(page.locator('.game [role="status"]')).toContainText(`${parcel[index]}, `)
      }
    })
  })
}

test.describe('the lane of a pull', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('stays lit with its dots to the end of the ride after the pointer leaves', async ({ page }) => {
    await openLevel(page, crateLevel)
    const [first] = shortestRouteTo(crateLevel, (state) => state !== crateLevel.initial)
    const box = (await magnet(page, first.id).boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    const dots = await page.locator('.game .route').evaluate((route) => route.innerHTML)
    expect(dots).not.toBe('')
    // Records every frame from the press until the pieces stand and the pointer, already gone, lights nothing.
    const frames = await magnet(page, first.id).evaluate((button: HTMLElement) => new Promise<{ time: number; lit: number; dots: string; moving: boolean }[]>((done) => {
      const seen: { time: number; lit: number; dots: string; moving: boolean }[] = []
      button.click()
      button.dispatchEvent(new PointerEvent('pointerleave'))
      const started = performance.now()
      const look = () => {
        const moving = Array.from(document.querySelectorAll('.game .parcel, .game .crate')).some((piece) => piece.getAnimations().length > 0)
        seen.push({
          time: performance.now(), moving, dots: document.querySelector('.game .route')!.innerHTML,
          lit: Math.max(...Array.from(document.querySelectorAll('.game .lane'), (lane) => Number(getComputedStyle(lane).opacity))),
        })
        if (performance.now() - started < 1500) requestAnimationFrame(look)
        else done(seen)
      }
      requestAnimationFrame(look)
    }))
    const ride = frames.filter(({ moving }) => moving)
    expect(ride.length).toBeGreaterThan(3)
    // An animation starts and ends a frame or two after the timer that counts the ride.
    const end = ride.at(-1)!.time - 60
    expect(end - ride[0].time).toBeGreaterThan(100)
    for (const frame of ride.filter(({ time }) => time < end)) expect(frame).toMatchObject({ lit: 1, dots })
    expect(frames.at(-1)).toMatchObject({ lit: 0, dots: '' })
  })
})
