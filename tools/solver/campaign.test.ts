import { deepStrictEqual, equal, ok } from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { parcels } from '../../src/game/logic/game.ts'
import { boards, parseBoard } from '../../src/levels/boards.ts'
import { levels, loadDistances } from '../../src/levels/index.ts'
import manifest from '../../src/levels/boards.json' with { type: 'json' }
import { curatedElementAttempts, tutorials } from './campaign.ts'
import { drawnElementLayouts, elementProfiles, elementsOf, elementVariants, layoutKey, qualifyElementLayout, tableBytes } from './candidates.ts'
import { shortestRoute, solve } from './solve.ts'

// SHA-256 of JSON.stringify of the forty boards in src/levels/boards.json at main 19caedf.
const mainManifestDigest = 'da732d40d8838b71b59a56ef840c64681a61c7d3191a54e51b47e2f82c3162ae'

const phases = [
  { first: 41, last: 52, tutorial: 41 },
  { first: 53, last: 64, tutorial: 53 },
  { first: 65, last: 76, tutorial: 65 },
  { first: 77, last: 88 },
  { first: 89, last: 100 },
]

const layout = (id: number) => manifest[id - 1]
const elements = (id: number) => elementsOf(layout(id))
const minimum = (id: number) => levels[id - 1].minimum
const range = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, offset) => first + offset)

function median(ids: readonly number[]) {
  const sorted = ids.map(minimum).sort((first, second) => first - second)
  const middle = sorted.length / 2
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[Math.floor(middle)]
}

// Level 1 delivers in one tap since the return to single steps; boards 2-40 are those released on main.
test('the manifest has 100 unique boards and keeps boards 2-40 from main', () => {
  equal(manifest.length, 100)
  equal(levels.length, 100)
  deepStrictEqual(manifest[0], { grid: ['A..', '...'], docks: ['W1A'] })
  equal(createHash('sha256').update(JSON.stringify([{ grid: ['.A.', '...'], docks: ['W1A'] }, ...manifest.slice(1, 40)])).digest('hex'), mainManifestDigest)
  equal(new Set(manifest.map(layoutKey)).size, 100)
  for (const id of range(1, 40)) deepStrictEqual(elements(id), [], `Level ${id} elements`)
})

test('levels 41-100 introduce the crate, toggle magnets and the gate in their phases', () => {
  for (const id of range(41, 52)) deepStrictEqual(elements(id), ['crate'], `Level ${id}`)
  for (const id of range(53, 64)) {
    ok(elements(id).includes('toggle') && !elements(id).includes('gate'), `Level ${id}`)
  }
  for (const id of range(65, 76)) {
    ok(elements(id).includes('gate') && !elements(id).includes('toggle'), `Level ${id}`)
  }

  const pairs = new Map<string, number>()
  for (const id of range(77, 88)) {
    equal(elements(id).length, 2, `Level ${id}`)
    pairs.set(elements(id).join('+'), (pairs.get(elements(id).join('+')) ?? 0) + 1)
  }
  for (const pair of ['crate+toggle', 'crate+gate', 'toggle+gate']) ok((pairs.get(pair) ?? 0) >= 3, pair)
  for (const id of range(89, 100)) deepStrictEqual(elements(id), ['crate', 'toggle', 'gate'], `Level ${id}`)
})

test('the tutorials 41, 53 and 65 have one new element and at most six moves', () => {
  deepStrictEqual(tutorials.map(({ id, grid, docks }) => [id, { grid, docks }]), [41, 53, 65].map((id) => [id, layout(id)]))
  deepStrictEqual([elements(41), elements(53), elements(65)], [['crate'], ['toggle'], ['gate']])
  for (const id of [41, 53, 65]) ok(minimum(id) <= 6, `Level ${id} minimum`)

  // Board 65 has no crate and the switch starts empty, so only a parcel moved onto it opens the gate.
  const gateBoard = boards[64]
  ok(gateBoard.gate)
  equal(gateBoard.initial.crate, undefined)
  ok(parcels.every((parcel) => gateBoard.initial[parcel] !== gateBoard.gate?.switch))
  const neverOpen = { ...gateBoard, walls: new Set([...gateBoard.walls, gateBoard.gate.cell]) }
  equal(shortestRoute(neverOpen), undefined)
})

test('every element on a non-tutorial board changes its minimum or makes it unsolvable when removed', () => {
  for (const id of range(42, 100).filter((id) => id !== 53 && id !== 65)) {
    for (const variant of elementVariants(layout(id))) {
      const board = parseBoard(id, variant.layout.grid, variant.layout.docks)
      ok(shortestRoute(board)?.minimum !== minimum(id), `Level ${id} without ${variant.element}`)
    }
  }
})

test('every generated board of levels 42-100 passes the generator filters of its phase', async () => {
  for (const [index, profile] of elementProfiles.entries()) {
    for (const [offset] of curatedElementAttempts[index].entries()) {
      const id = profile.first + offset
      const board = boards[id - 1]
      equal(board.width, 5, `Level ${id} width`)
      equal(board.height, 4, `Level ${id} height`)
      ok(board.magnets.length >= 6 && board.magnets.length <= 9, `Level ${id} magnet count`)
      // The same qualification as the generator: phase minimum range and shortest solution limit,
      // effective magnets, a shared move of two parcels, wall influence, element and table filters.
      const candidate = await qualifyElementLayout(layout(id), profile, id)
      ok(candidate, `Level ${id} fails the filters of seed ${profile.seed}`)
      equal(candidate.minimum, minimum(id), `Level ${id} minimum`)
    }
  }
})

test('difficulty rises through levels 41-100', () => {
  for (const { first, last, tutorial } of phases) {
    const ordered = range(tutorial === undefined ? first : first + 1, last)
    if (tutorial !== undefined) ok(minimum(tutorial) < minimum(ordered[0]), `Tutorial ${tutorial} comes first`)
    for (const id of ordered.slice(1)) ok(minimum(id) >= minimum(id - 1), `Level ${id} difficulty order`)
  }
  ok(median(range(89, 100)) >= median(range(77, 88)))
  ok(median(range(77, 88)) > median(range(29, 40)))
  ok(median(range(89, 100)) > median(range(29, 40)))
})

test('levels 41-100 are solvable and match their minimums and tables', async () => {
  for (const level of levels.slice(40)) {
    const { minimum: solved, winning } = solve(level)
    equal(solved, level.minimum, `Level ${level.id} minimum`)
    deepStrictEqual(Object.fromEntries(winning), { ...await loadDistances(level) }, `Level ${level.id} table`)
  }
})

test('every table is within 100 kB gzip also as the chunk Vite builds from it', async () => {
  for (const board of boards) {
    const { build } = await tableBytes(board)
    ok(build <= 100_000, `Table ${board.id} is ${build} bytes gzip after the build`)
  }
})

test('the curated attempts reproduce the generated boards of levels 41-100', () => {
  for (const [index, profile] of elementProfiles.entries()) {
    const attempts = curatedElementAttempts[index]
    const drawn = drawnElementLayouts(profile, Math.max(...attempts))
    for (const [offset, attempt] of attempts.entries()) {
      deepStrictEqual(layout(profile.first + offset), drawn[attempt - 1], `Level ${profile.first + offset}`)
    }
  }
})
