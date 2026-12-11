import { deepStrictEqual, equal, ok } from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { isWon, pull } from '../../src/game/logic/game.ts'
import type { State } from '../../src/game/logic/game.ts'
import { boards, parseBoard } from '../../src/levels/boards.ts'
import { levels, loadDistances, tutorialLevels } from '../../src/levels/index.ts'
import manifest from '../../src/levels/boards.json' with { type: 'json' }
import attempts from './attempts.json' with { type: 'json' }
import { tutorials, worlds } from './campaign.ts'
import { drawLayout, elementsOf, elementVariants, layoutKey, qualifyLayout, tableBytes } from './candidates.ts'
import { difficultyReport, reportedLevels } from './difficulty-report.ts'
import { difficultyOf } from './difficulty.ts'
import { shortestRoute, solve } from './solve.ts'

const elementTutorials = [21, 41, 61]
const range = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, offset) => first + offset)
const regular = range(6, 100).filter((id) => !elementTutorials.includes(id))
const layout = (id: number) => manifest[id - 1]
const elements = (id: number) => elementsOf(layout(id))
const difficulties = boards.map(difficultyOf)
const difficulty = (id: number) => difficulties[id - 1]
const mean = (ids: readonly number[]) => ids.reduce((sum, id) => sum + difficulty(id).minimum, 0) / ids.length

test('the manifest has 100 unique boards', () => {
  equal(manifest.length, 100)
  equal(levels.length, 100)
  equal(new Set(manifest.map(layoutKey)).size, 100)
})

test('every world uses the elements the plan gives it', () => {
  for (const id of range(1, 20)) deepStrictEqual(elements(id), [], `Level ${id}`)
  for (const id of range(21, 40)) deepStrictEqual(elements(id), ['toggle'], `Level ${id}`)
  for (const id of range(41, 60)) ok(elements(id).includes('crate') && !elements(id).includes('gate'), `Level ${id}`)
  for (const id of range(61, 80)) ok(elements(id).includes('gate') && elements(id).length <= 2 || id === 61, `Level ${id}`)
  for (const id of range(81, 100)) deepStrictEqual(elements(id), ['crate', 'toggle', 'gate'], `Level ${id}`)
})

test('the tutorials are the hand-made boards and each introduces one new element', () => {
  for (const { id, grid, docks } of tutorials) deepStrictEqual(layout(id), { grid, docks }, `Level ${id}`)
  deepStrictEqual(tutorials.map(({ id }) => id), tutorialLevels)
  deepStrictEqual([21, 41, 61].map(elements), [['toggle'], ['crate'], ['crate', 'gate']])
  deepStrictEqual([1, 2].map((id) => difficulty(id).minimum), [1, 2])
  equal(difficulty(3).parcels, 2)
  ok(difficulty(4).stopper, 'Level 4 needs a parcel as a stopper')
  equal(difficulty(4).wrongMoves, 0)
  ok(difficulty(5).wrongMoves > 0, 'Level 5 has a tempting wrong move')
  for (const id of elementTutorials) ok(difficulty(id).minimum >= difficulty(id).parcels + 2, `Level ${id} minimum`)
})

test('pushing to the opposite side is the only way through level 21', () => {
  const board = boards[20]
  const route = shortestRoute(board)
  deepStrictEqual(route?.moves.map(({ magnet }) => magnet.id), ['W1T', 'W1T', 'S5A'])
  equal(route?.shortestSolutions, 1)
  const [variant] = elementVariants(layout(21))
  equal(shortestRoute(parseBoard(21, variant.layout.grid, variant.layout.docks)), undefined)
})

test('the shortest solution has at least parcels + 2 moves, from level 10 at least parcels + 3', () => {
  for (const id of regular) {
    ok(difficulty(id).minimum >= difficulty(id).parcels + (id < 10 ? 2 : 3), `Level ${id}`)
  }
})

test('every five levels have one that needs a parcel as a stopper', () => {
  for (let first = 1; first <= 100; first += 5) {
    ok(range(first, first + 4).some((id) => difficulty(id).stopper), `Levels ${first}-${first + 4}`)
  }
})

test('every regular level has a tempting wrong move', () => {
  for (const id of regular) ok(difficulty(id).wrongMoves > 0, `Level ${id}`)
})

test('the greedy player fails on enough levels that at most 18 are trivial', () => {
  const trivial = reportedLevels().filter((level) => level.trivial).map(({ id }) => id)
  ok(trivial.length <= 18, `Trivial levels: ${trivial.join(', ')}`)
})

test('difficulty rises within the worlds and between them', () => {
  const worldMeans = worlds.map(({ first }) => mean(regular.filter((id) => id >= first && id < first + 20)))
  for (const [index, current] of worldMeans.entries()) {
    if (index > 0) ok(current > worldMeans[index - 1], `World ${index + 1}`)
    const fives = range(0, 3)
      .map((row) => range(worlds[index].first + row * 5, worlds[index].first + row * 5 + 4))
      .map((ids) => ids.filter((id) => regular.includes(id)))
      .filter((ids) => ids.length > 0)
    for (const [row, ids] of fives.entries()) {
      if (row > 0) ok(mean(ids) >= mean(fives[row - 1]), `Levels from ${ids[0]}`)
    }
  }
})

test('every element changes the minimum or makes the level unsolvable when removed', () => {
  for (const id of range(21, 100)) {
    for (const variant of elementVariants(layout(id))) {
      const board = parseBoard(id, variant.layout.grid, variant.layout.docks)
      ok(shortestRoute(board)?.minimum !== difficulty(id).minimum, `Level ${id} without ${variant.element}`)
    }
  }
})

test('the toggle magnet is a trap in at least half of its levels and appears often enough', () => {
  const toggles = range(22, 100).filter((id) => elements(id).includes('toggle'))
  const traps = toggles.filter((id) => difficulty(id).toggleWrongMoves > 0)
  ok(traps.length * 2 >= toggles.length, `${traps.length} of ${toggles.length}`)
  for (const first of [41, 61]) {
    ok(toggles.filter((id) => id >= first && id < first + 20).length >= 8, `World from ${first}`)
  }
})

test('every level is solvable and matches its minimum and its table', async () => {
  for (const level of levels) {
    const { minimum, winning } = solve(level)
    equal(level.minimum, minimum, `Level ${level.id} minimum`)
    deepStrictEqual({ ...await loadDistances(level) }, Object.fromEntries(winning), `Level ${level.id} table`)
  }
})

test('level 4 cannot be replayed without its stopper', () => {
  // With B gone A slides past the column of its dock to the edge.
  const board = boards[3]
  const route = shortestRoute(board)
  ok(route)
  let state: State = { ...board.initial, B: -1 }
  for (const { magnet } of route.moves) state = pull(board, state, magnet)
  equal(isWon(state), false)
})

test('the generator draws and accepts every generated level in its recorded attempt', () => {
  deepStrictEqual(Object.keys(attempts).map(Number), regular)
  for (const [key, attempt] of Object.entries(attempts)) {
    const id = Number(key)
    const world = worlds[Math.ceil(id / 20) - 1]
    const drawn = drawLayout(world, attempt)
    deepStrictEqual(drawn, layout(id), `Level ${id}`)
    ok(qualifyLayout(drawn, world, attempt), `Level ${id} filters`)
  }
})

test('every table is within 100 kB gzip also as the chunk Vite builds from it', async () => {
  for (const board of boards) {
    const { build } = await tableBytes(board)
    ok(build <= 100_000, `Table ${board.id} is ${build} bytes gzip after the build`)
  }
})

test('the difficulty table in the documentation is current', () => {
  const written = readFileSync(new URL('../../docs/game/DIFFICULTY.md', import.meta.url), 'utf8')
  equal(written, difficultyReport(reportedLevels()))
})
