import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Page } from '@playwright/test'
import { isRepelling, isWon, moveLimit, positionKey, pull } from '../src/game/logic/game.ts'
import type { DistanceTable, Level, Magnet, State } from '../src/game/logic/game.ts'
import { levels } from '../src/levels/index.ts'
import cs from '../src/i18n/cs.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'

const crateLevel = levels[40]
const toggleLevel = levels[52]
const gateLevel = levels[64]
const progressKey = 'parcel-pull.campaign'
const pullArrows = { N: '↑', E: '→', S: '↓', W: '←' }
const pushArrows = { N: '↓', E: '←', S: '↑', W: '→' }

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

function distances(level: Level): DistanceTable {
  return JSON.parse(readFileSync(resolve('src/levels/distances', `${level.id}.json`), 'utf8')) as DistanceTable
}

function solvable(table: DistanceTable, state: State) {
  return !isWon(state) && table[positionKey(state)] !== undefined
}

function successors(level: Level, state: State) {
  return level.magnets.flatMap((magnet) => {
    const next = pull(level, state, magnet)
    return next === state ? [] : [{ magnet, next }]
  })
}

// Breadth-first over solvable states: the shortest route whose last move reaches a state accepted by `goal`.
function shortestRouteTo(level: Level, goal: (state: State, previous: State) => boolean): Magnet[] {
  const table = distances(level)
  const queue: { state: State; route: Magnet[] }[] = [{ state: level.initial, route: [] }]
  const seen = new Set([positionKey(level.initial)])
  while (queue.length > 0) {
    const { state, route } = queue.shift()!
    for (const { magnet, next } of successors(level, state)) {
      if (goal(next, state)) return [...route, magnet]
      const key = positionKey(next)
      if (seen.has(key) || !solvable(table, next)) continue
      seen.add(key)
      queue.push({ state: next, route: [...route, magnet] })
    }
  }
  throw new Error(`No route found on level ${level.id}`)
}

function blockingRoute(level: Level) {
  const table = distances(level)
  return shortestRouteTo(level, (state) => !isWon(state) && table[positionKey(state)] === undefined)
}

// Depth-first: exactly `moveLimit` effective moves that neither win nor block.
function exhaustingRoute(level: Level) {
  const table = distances(level)
  const walk = (state: State, route: Magnet[]): Magnet[] | undefined => {
    if (route.length === moveLimit(level)) return route
    for (const { magnet, next } of successors(level, state)) {
      if (!solvable(table, next)) continue
      const found = walk(next, [...route, magnet])
      if (found) return found
    }
    return undefined
  }
  const route = walk(level.initial, [])
  if (!route) throw new Error(`Level ${level.id} cannot run out of moves`)
  return route
}

function hintedMagnet(level: Level) {
  const table = distances(level)
  const distance = table[positionKey(level.initial)]!
  return level.magnets.find((magnet) => table[positionKey(pull(level, level.initial, magnet))] === distance - 1)!
}

// Resolves a color token the way the page computes it, for comparison with computed styles.
function tokenColor(page: Page, token: string) {
  return page.evaluate((token) => {
    const probe = document.createElement('span')
    probe.style.color = `var(${token})`
    document.body.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }, token)
}

function holdsSwitch(level: Level, state: State) {
  return [state.A, state.B, state.C, state.crate].includes(level.gate!.switch)
}

function cellOf(level: Level, index: number) {
  return { column: String(index % level.width + 1), row: String(Math.floor(index / level.width) + 1) }
}

function action(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

function magnet(page: Page, id: string) {
  return page.locator(`button[data-magnet="${id}"]`)
}

async function play(page: Page, route: readonly Magnet[]) {
  for (const { id } of route) await magnet(page, id).click()
}

function moves(page: Page, count: number) {
  return expect(page.locator('.moves')).toHaveText(`Moves: ${count}`)
}

// Saved wins before `level` make it the first unfinished board, so Continue opens it.
type Opening = { hints?: number; copy?: typeof en; pauseClock?: boolean }

async function openLevel(page: Page, level: Level, { hints = 0, copy = en, pauseClock = false }: Opening = {}) {
  const results = Object.fromEntries(levels.slice(0, level.id - 1).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
  await page.addInitScript(({ key, saved }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(saved))
  }, { key: progressKey, saved: { version: 3, sound: false, hints, results } })
  await page.goto('/')
  if (pauseClock) await page.clock.pauseAt(Date.now() + 60_000)
  await action(page, copy.continue).click()
  await expect(page.locator('.level-label')).toHaveText(copy.level.replace('{count}', String(level.id)))
}

async function expectCrateAt(page: Page, level: Level, index: number) {
  const { column, row } = cellOf(level, index)
  const crate = page.locator('.crate')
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
    await expect.poll(log).toContain('crate:200')

    await page.evaluate(() => { (window as unknown as { __animations: string[] }).__animations.length = 0 })
    await expect.poll(() => page.locator('.crate').evaluate((crate) => crate.getAnimations().length)).toBe(0)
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
  expect(await page.locator('.crate').evaluate((crate) => crate.getAnimations().length)).toBe(0)

  const image = (selector: string) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).backgroundImage)
  expect(await image('.crate')).toMatch(/crate\.webp/)
  expect(await image('.parcel:not([hidden])')).toMatch(/parcel-[abc]\.webp/)
  expect(await image('.cell:not(.wall)')).not.toMatch(/url\(/)
})

test('shows wall and crate patterns that differ on a board with both', async ({ page }) => {
  const level = levels.find((candidate) => candidate.initial.crate !== undefined && candidate.walls.size > 0)!
  await openLevel(page, level)
  const image = (selector: string) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).backgroundImage)
  expect(await image('.wall')).toMatch(/wall\.webp/)
  expect(await image('.crate')).toMatch(/crate\.webp/)
})

test('turns the toggle magnet chevron with its polarity after a move, Undo and Restart', async ({ page }) => {
  await openLevel(page, toggleLevel)
  const toggle = toggleLevel.magnets.find((candidate) => candidate.toggle !== undefined)!
  const button = magnet(page, toggle.id)
  const arrow = button.locator('.magnet-arrow')
  const pullArrow = pullArrows[toggle.side]
  const pushArrow = pushArrows[toggle.side]
  const ring = () => button.evaluate((element) => {
    const before = getComputedStyle(element, '::before')
    return { radius: getComputedStyle(element).borderTopLeftRadius, border: before.borderTopStyle }
  })

  await expect(button).toHaveClass(/\btoggle\b/)
  await expect(button).toHaveAttribute('data-polarity', 'pull')
  await expect(arrow).toHaveText(pullArrow)
  const pulling = await ring()

  expect(isRepelling(pull(toggleLevel, toggleLevel.initial, toggle), toggle)).toBe(true)
  await button.click()
  await moves(page, 1)
  await expect(button).toHaveAttribute('data-polarity', 'push')
  await expect(arrow).toHaveText(pushArrow)
  expect((await ring()).border).not.toBe(pulling.border)

  await action(page, en.undo).click()
  await moves(page, 0)
  await expect(button).toHaveAttribute('data-polarity', 'pull')
  await expect(arrow).toHaveText(pullArrow)

  await button.click()
  await expect(arrow).toHaveText(pushArrow)
  await action(page, en.restart).click()
  await moves(page, 0)
  await expect(button).toHaveAttribute('data-polarity', 'pull')
  await expect(arrow).toHaveText(pullArrow)
})

test('draws the toggle magnet round, unlike a neutral magnet on the same board', async ({ page }) => {
  const level = levels.find((candidate) => candidate.magnets.some((entry) => entry.toggle !== undefined) &&
    candidate.magnets.some((entry) => entry.toggle === undefined && entry.parcel === undefined))!
  await openLevel(page, level)
  const shape = (selector: string) => page.locator(selector).first().evaluate((element) => {
    const before = getComputedStyle(element, '::before')
    return { radius: getComputedStyle(element).borderTopLeftRadius, ring: `${before.borderTopWidth} ${before.borderTopColor}` }
  })
  const toggle = await shape('.magnet.toggle')
  const neutral = await shape('.magnet:not(.dock):not(.toggle)')
  expect(toggle.radius).not.toBe(neutral.radius)
  expect(toggle.ring).not.toBe(neutral.ring)
  expect(toggle.ring).toBe(`2px ${await tokenColor(page, '--accent')}`)
})

test('shows the gate state for the next move after a move, Undo and Restart', async ({ page }) => {
  await openLevel(page, gateLevel)
  const { cell: gateIndex, switch: switchIndex } = gateLevel.gate!
  const gate = page.locator('.cell.gate')
  const plate = page.locator('.cell.switch')
  await expect(gate).toHaveCSS('--column', cellOf(gateLevel, gateIndex).column)
  await expect(plate).toHaveCSS('--column', cellOf(gateLevel, switchIndex).column)
  await expect(gate).toHaveAttribute('data-open', 'false')

  const styles = () => page.evaluate(() => Object.fromEntries(['.cell.gate', '.cell.switch', '.cell.wall', '.cell:not(.wall, .gate, .switch)']
    .map((selector) => {
      const computed = getComputedStyle(document.querySelector(selector)!)
      return [selector, `${computed.backgroundImage} ${computed.backgroundSize}`]
    })))
  const closed = await styles()
  expect(new Set(Object.values(closed)).size).toBe(4)

  const opening = shortestRouteTo(gateLevel, (state) => holdsSwitch(gateLevel, state))
  await play(page, opening)
  await expect(gate).toHaveAttribute('data-open', 'true')
  const open = (await styles())['.cell.gate']
  expect(open).not.toBe(closed['.cell.gate'])
  expect(open).not.toBe(closed['.cell:not(.wall, .gate, .switch)'])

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

    test('names docks and parcels by their color instead of a letter', async ({ page }) => {
      const level = levels[9]
      await openLevel(page, level, { copy })
      const colors = { A: 'Cyan', B: 'Amber', C: 'Magenta' } as const
      const sides = { N: 'north', E: 'east', S: 'south', W: 'west' } as const
      for (const { id, side, index, parcel } of level.magnets) {
        if (!parcel) continue
        await expect(magnet(page, id)).toHaveAttribute('aria-label', text('dock', {
          color: copy[`dock${colors[parcel]}`], side: copy[sides[side]], index: index + 1,
        }))
      }
      const status = page.locator('.controls [role="status"]')
      for (const parcel of ['A', 'B', 'C'] as const) {
        await expect(status).toContainText(text('parcelPosition', { color: copy[`parcel${colors[parcel]}`], ...cellOf(level, level.initial[parcel]) }))
      }
    })

    test('describes the crate position and announces its move', async ({ page }) => {
      await openLevel(page, crateLevel, { copy })
      const status = page.locator('.controls [role="status"]')
      await expect(status).toContainText(text('cratePosition', cellOf(crateLevel, crateLevel.initial.crate!)))
      const route = shortestRouteTo(crateLevel, (state) => state.crate !== crateLevel.initial.crate)
      await play(page, route)
      const moved = route.reduce<State>((state, step) => pull(crateLevel, state, step), crateLevel.initial)
      await expect(status).toContainText(text('crateMoved'))
      await expect(status).toContainText(text('cratePosition', cellOf(crateLevel, moved.crate!)))
    })

    test('describes the switch and gate and announces the gate opening', async ({ page }) => {
      await openLevel(page, gateLevel, { copy })
      const status = page.locator('.controls [role="status"]')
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
      await expect(page.locator('.controls [role="status"]')).toContainText(text('gateClosed'))
      await expect(page.locator('.cell.gate')).toHaveAttribute('data-open', 'false')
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

const introductions = [
  { level: crateLevel, highlighted: ['.crate'] },
  { level: toggleLevel, highlighted: ['.magnet.toggle'] },
  { level: gateLevel, highlighted: ['.cell.switch', '.cell.gate'] },
]

test.describe('introductions', () => {
  test.use({ reducedMotion: 'no-preference' })

  for (const { level, highlighted } of introductions) {
    test(`highlights the new element on level ${level.id} for 1500 ms without blocking input`, async ({ page }) => {
      await page.clock.install()
      await openLevel(page, level, { pauseClock: true })
      const marks = highlighted.map((selector) => page.locator(`${selector}.tutorial-feature, ${selector}.tutorial-magnet`))
      for (const mark of marks) await expect(mark).toHaveCount(1)
      await page.clock.runFor(1400)
      for (const mark of marks) await expect(mark).toHaveCount(1)
      await page.clock.runFor(150)
      for (const mark of marks) await expect(mark).toHaveCount(0)

      await page.reload()
      await page.clock.pauseAt(Date.now() + 120_000)
      await action(page, en.continue).click()
      for (const mark of marks) await expect(mark).toHaveCount(1)
      await magnet(page, hintedMagnet(level).id).click()
      await moves(page, 1)
    })
  }
})

for (const { level, highlighted } of introductions) {
  test(`keeps the level ${level.id} highlight static and at most 120 ms with reduced motion`, async ({ page }) => {
    await page.clock.install()
    await openLevel(page, level, { pauseClock: true })
    for (const selector of highlighted) {
      const mark = page.locator(`${selector}.tutorial-feature, ${selector}.tutorial-magnet`)
      await expect(mark).toHaveCount(1)
      expect(await mark.evaluate((element) => [
        getComputedStyle(element).animationName, getComputedStyle(element, '::before').animationName,
      ])).toEqual(['none', 'none'])
    }
    await page.clock.runFor(121)
    for (const selector of highlighted) {
      await expect(page.locator(`${selector}.tutorial-feature, ${selector}.tutorial-magnet`)).toHaveCount(0)
    }
  })
}

test('unlocks level 41 for a player who won levels 1-40 before the update', async ({ page }) => {
  await openLevel(page, crateLevel)
  await action(page, en.pause).click()
  await action(page, en.levels).click()
  await expect(action(page, 'Level 41, stars: 0')).toBeEnabled()
  await expect(action(page, 'Level 42, locked')).toBeDisabled()
  await expect(action(page, 'Level 40, stars: 3')).toBeEnabled()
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
      await expect(button.locator('.magnet-arrow')).toHaveText((repelling ? pushArrows : pullArrows)[toggle.side])
      await expect.poll(() => button.evaluate((element) => getComputedStyle(element, '::before').borderTopStyle))
        .toBe(repelling ? 'dashed' : 'solid')
    }
    for (const parcel of ['A', 'B', 'C'] as const) {
      if (state[parcel] < 0) continue
      await expect(page.locator(`.parcel[data-parcel="${parcel}"]`)).toHaveCSS('--column', cellOf(level, state[parcel]).column)
    }
    if (step > 0) await action(page, en.undo).click()
  }
  await expect(action(page, en.undo)).toBeDisabled()
})

// The crate tutorial board 41 can neither block nor run out of moves, so the first full crate board stands in.
for (const { feature, level } of [
  { feature: 'crate', level: levels[45] },
  { feature: 'toggle magnet', level: toggleLevel },
  { feature: 'switch and gate', level: gateLevel },
]) {
  test.describe(`${feature} board ${level.id}`, () => {
    test('recommends a hinted magnet that brings the board one move closer', async ({ page }) => {
      await openLevel(page, level, { hints: 1 })
      await action(page, en.hint).click()
      await action(page, en.useHint).click()
      await expect(page.locator('.magnet.hint-magnet')).toHaveAttribute('data-magnet', hintedMagnet(level).id)
      await magnet(page, hintedMagnet(level).id).click()
      await moves(page, 1)
    })

    test('reports a blocked route and recovers with Undo', async ({ page }) => {
      await openLevel(page, level)
      const route = blockingRoute(level)
      await play(page, route)
      const blocked = page.getByRole('heading', { name: en.routeBlocked })
      await expect(blocked).toBeVisible()
      await page.getByRole('dialog').getByRole('button', { name: en.undo, exact: true }).click()
      await expect(blocked).toBeHidden()
      await moves(page, route.length - 1)
    })

    test('runs out of moves at the limit', async ({ page }) => {
      await openLevel(page, level)
      const route = exhaustingRoute(level)
      await play(page, route)
      await expect(page.getByRole('heading', { name: en.outOfMoves })).toBeVisible()
      await page.getByRole('dialog').getByRole('button', { name: en.restart, exact: true }).click()
      await moves(page, 0)
    })
  })
}

test.describe('focus on entering a board', () => {
  for (const level of [crateLevel, toggleLevel, gateLevel]) {
    test(`keeps the focus ring off the first magnet after a click on level ${level.id}`, async ({ page }) => {
      await openLevel(page, level)
      const first = page.locator('.board .magnet').first()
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
    const first = page.locator('.board .magnet').first()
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
      await expect(page.getByRole('dialog').getByRole('button', { name: en.close, exact: true })).toBeInViewport({ ratio: 1 })

      const locked = page.locator('[data-level="42"]')
      await expect(locked.locator('svg.lock-icon')).toHaveCount(1)
      await expect(locked.locator('.rating')).toHaveCount(0)
      await expect(page.locator('[data-level="40"] .lock-icon')).toHaveCount(0)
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

test('keeps the next-level mark apart from the keyboard focus ring in the level picker', async ({ page }) => {
  const results = Object.fromEntries(levels.slice(0, 40).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
  await page.addInitScript(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)),
    { key: progressKey, saved: { version: 3, sound: false, hints: 0, results } })
  await page.goto('/')
  await expect(action(page, en.continue)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(action(page, en.newGame)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(action(page, en.levels)).toBeFocused()
  await page.keyboard.press('Enter')
  const upcoming = page.locator('[data-level="41"]')
  const previous = page.locator('[data-level="40"]')
  const look = (button: typeof upcoming) => button.evaluate((element) => {
    const computed = getComputedStyle(element)
    return {
      outline: computed.outlineStyle, ring: computed.outlineColor, shadow: computed.boxShadow,
      inset: -parseFloat(computed.outlineOffset), thickness: parseFloat(computed.outlineWidth),
      background: computed.backgroundColor, color: computed.color,
    }
  })
  const accent = await tokenColor(page, '--accent')

  await expect(upcoming).toBeFocused()
  expect(await upcoming.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
  const contrast = await tokenColor(page, '--accent-contrast')
  const focusedMark = await look(upcoming)
  expect(focusedMark).toMatchObject({ outline: 'solid', ring: contrast, shadow: 'none', background: accent })
  // The ring must lie inside the accent fill, with accent between it and the button edge.
  expect(focusedMark.inset).toBeGreaterThan(focusedMark.thickness)

  await page.keyboard.press('Shift+Tab')
  await expect(previous).toBeFocused()
  const marked = await look(upcoming)
  const focused = await look(previous)
  expect(marked).toMatchObject({ outline: 'none', shadow: 'none', background: accent, color: contrast })
  expect(focused.outline).toBe('solid')
  expect(focused.background).not.toBe(accent)
})

test('draws a neon chevron between every magnet and the board', async ({ page }) => {
  await openLevel(page, levels[9])
  const board = await page.locator('.board-bed').boundingBox()
  expect(board).toBeTruthy()
  for (const { id, side, parcel } of levels[9].magnets) {
    const button = magnet(page, id)
    const arrow = button.locator('.magnet-arrow')
    await expect(arrow).toHaveText(pullArrows[side])
    await expect(arrow).toHaveAttribute('data-direction', side)
    const chevron = await arrow.boundingBox()
    const cell = await button.boundingBox()
    expect(chevron && cell && board).toBeTruthy()
    if (!chevron || !cell || !board) continue
    expect(Math.min(chevron.width, chevron.height)).toBeGreaterThanOrEqual(14)
    expect(Math.max(chevron.width, chevron.height)).toBeGreaterThanOrEqual(27)
    // The chevron fills the band on the grid side of the magnet's cell, so it sits between the magnet and the board.
    const toward = { N: chevron.y + chevron.height - (cell.y + cell.height), S: cell.y - chevron.y, E: cell.x - chevron.x, W: chevron.x + chevron.width - (cell.x + cell.width) }[side]
    expect(Math.abs(toward)).toBeLessThanOrEqual(cell.width * 0.05)
    const paint = await arrow.evaluate((element) => ({
      color: getComputedStyle(element).color,
      lines: getComputedStyle(element, '::before').backgroundColor,
    }))
    expect(paint.lines).toBe(paint.color)
    if (!parcel) continue
    // The dock's chevron glows in its parcel's neon.
    expect(paint.color).toBe(await button.evaluate((element) => getComputedStyle(element).getPropertyValue('--parcel-neon').trim())
      .then((hex) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`))
  }
})

test('pairs parcels and docks by color alone, with no symbol', async ({ page }) => {
  await openLevel(page, levels[9])
  await expect(page.locator('.parcel-symbol')).toHaveCount(0)
  const neons = new Set<string>()
  for (const parcel of ['A', 'B', 'C'] as const) {
    const look = await page.locator(`.parcel[data-parcel="${parcel}"]`).evaluate((element) => {
      const dock = document.querySelector(`.dock[data-parcel="${(element as HTMLElement).dataset.parcel}"]`)!
      return {
        neon: getComputedStyle(element).getPropertyValue('--parcel-neon').trim(),
        dockNeon: getComputedStyle(dock).getPropertyValue('--parcel-neon').trim(),
        panel: getComputedStyle(element, '::before').backgroundImage,
        glow: getComputedStyle(element).filter,
        dockGlow: getComputedStyle(dock, '::before').filter,
      }
    })
    expect(look.neon).toBe(look.dockNeon)
    expect(look.panel).toContain('linear-gradient')
    expect(look.glow).toContain('drop-shadow')
    expect(look.dockGlow).toContain('drop-shadow')
    neons.add(look.neon)
  }
  expect(neons.size).toBe(3)
  const neutral = await page.locator('.magnet:not(.dock):not(.toggle)').first().evaluate((element) => getComputedStyle(element, '::before').filter)
  expect(neutral).not.toContain('drop-shadow')
})

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test.describe(`toggle chevron with ${reducedMotion} motion`, () => {
    test.use({ reducedMotion })

    test('turns the chevron into the board and changes its color when the toggle magnet pushes', async ({ page }) => {
      await openLevel(page, toggleLevel)
      const toggle = toggleLevel.magnets.find((candidate) => candidate.toggle !== undefined)!
      const arrow = magnet(page, toggle.id).locator('.magnet-arrow')
      await expect(arrow).toHaveAttribute('data-direction', toggle.side)
      const look = () => arrow.evaluate((element) => ({
        color: getComputedStyle(element).color,
        running: getComputedStyle(element, '::before').animationName,
      }))
      const pulling = await look()
      expect(pulling.running).toBe(reducedMotion === 'reduce' ? 'none' : 'chevron-run')
      await arrow.evaluate((element) => {
        const animate = element.animate.bind(element)
        element.animate = (keyframes, options) => {
          (window as unknown as { __flashes: number }).__flashes = ((window as unknown as { __flashes?: number }).__flashes ?? 0) + 1
          return animate(keyframes, options)
        }
      })
      await magnet(page, toggle.id).click()
      await moves(page, 1)
      await expect(arrow).toHaveText(pushArrows[toggle.side])
      await expect(arrow).not.toHaveAttribute('data-direction', toggle.side)
      expect((await look()).color).not.toBe(pulling.color)
      // Pushing turns the chevron neutral white, so it never reads as the amber dock.
      expect((await look()).color).toBe('rgb(255, 255, 255)')
      const flashes = await page.evaluate(() => (window as unknown as { __flashes?: number }).__flashes ?? 0)
      expect(flashes).toBe(reducedMotion === 'reduce' ? 0 : 1)
    })
  })
}
