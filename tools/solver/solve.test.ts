import { deepStrictEqual, equal, ok, throws } from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { isWon, parcels, positionKey as positionKeyOf, pull } from '../../src/game/logic/game.ts'
import type { Board, State } from '../../src/game/logic/game.ts'
import { boards, parseBoard } from '../../src/levels/boards.ts'
import { legacyLevelIds, levels, loadDistances } from '../../src/levels/index.ts'
import manifest from '../../src/levels/boards.json' with { type: 'json' }
import { layoutKey } from './candidates.ts'
import { shortestRoute, solve } from './solve.ts'

const prototypeResults = [
  [1, 1], [3, 1], [6, 3], [7, 1], [8, 1], [9, 3],
  [11, 8], [10, 4], [11, 1], [12, 3], [14, 6], [15, 1],
]

const legacyBoards = [
  { previousId: 13, currentId: 40, grid: ['...C.', '.#...', 'A..#.', 'B...#'], docks: ['S1A', 'E1B', 'N1C', 'N5', 'S4', 'W3', 'S5', 'W1'], result: [22, 4] },
  { previousId: 14, currentId: 39, grid: ['.A..#', '.....', '.#...', 'B...C'], docks: ['S1A', 'E4B', 'N1C', 'W1', 'E1', 'W4', 'N5'], result: [22, 20] },
  { previousId: 15, currentId: 38, grid: ['..AC.', '..#..', '.....', '.B...'], docks: ['N2A', 'S3B', 'W4C', 'S5', 'N4', 'E1'], result: [21, 29] },
]

const phaseLimits = [
  { through: 2, parcels: 1, walls: [0, 0], moves: [1, 3], maxSolutions: 1 },
  { through: 5, parcels: 2, walls: [0, 0], moves: [6, 8], maxSolutions: 5 },
  { through: 9, parcels: 2, walls: [1, 2], moves: [9, 11], maxSolutions: 8 },
  { through: 16, parcels: 3, walls: [1, 2], moves: [12, 16], maxSolutions: 16 },
  { through: 28, parcels: 3, walls: [1, 3], moves: [14, 19], maxSolutions: 24 },
  { through: 40, parcels: 3, walls: [1, 3], moves: [17, 24], maxSolutions: 32 },
]

test('preserves the twelve brief layouts and the exact three relocated prototype layouts', () => {
  const brief = readFileSync(new URL('../../docs/game/BRIEF.md', import.meta.url), 'utf8')
  const definition = brief.match(/### Prvních 12 úrovní\s+```json\r?\n([\s\S]+?)\r?\n```/)
  ok(definition)
  deepStrictEqual(manifest.slice(0, 12), JSON.parse(definition[1]))

  equal(Object.keys(legacyLevelIds).length, legacyBoards.length)
  for (const { previousId, currentId, grid, docks } of legacyBoards) {
    equal(legacyLevelIds[previousId], currentId)
    deepStrictEqual(manifest[currentId - 1], { grid, docks })
    equal(shortestRoute(boards[currentId - 1], 19), undefined)
  }
})

// SHA-256 of src/levels/distances.json at main 19caedf, the single table file before the split per board.
const mainDistancesDigest = '3f73a7dccb9f570be6d141a1521a879d1f2fdc17cbff05ed0916dcc20ffd5c62'

test('the tables of boards 2-40 match the combined table released on main key for key', async () => {
  const tables = await Promise.all(levels.slice(0, 40).map(loadDistances))
  // Level 1 delivers in one tap now; its table on main was the two-step board.
  tables[0] = { 0: 0, c9: 1, oi: 2 }
  const combined = `[\n${tables.map((table) => `  ${JSON.stringify(table)}`).join(',\n')}\n]\n`
  equal(createHash('sha256').update(combined).digest('hex'), mainDistancesDigest)
})

test('every board has its own distance table within 100 kB gzip and no table is left over', () => {
  const directory = new URL('../../src/levels/distances/', import.meta.url)
  deepStrictEqual(readdirSync(directory).sort(), boards.map(({ id }) => `${id}.json`).sort())
  for (const name of readdirSync(directory)) {
    const size = gzipSync(readFileSync(new URL(name, directory))).byteLength
    ok(size <= 100_000, `Table ${name} is ${size} bytes gzip`)
  }
})

test('all hundred boards are unique and the first forty satisfy their phase limits and match the runtime distance tables', async () => {
  equal(boards.length, 100)
  equal(levels.length, 100)
  const distances = await Promise.all(levels.slice(0, 40).map(loadDistances))
  equal(new Set(manifest.map(layoutKey)).size, 100)

  let previousMinimum = 0
  for (const [index, board] of boards.slice(0, 40).entries()) {
    const phase = phaseLimits.find(({ through }) => board.id <= through)
    ok(phase)
    const { minimum, shortestSolutions, winning } = solve(board)
    const [minMoves, maxMoves] = phase.moves
    const [minWalls, maxWalls] = phase.walls
    ok(minimum >= minMoves && minimum <= maxMoves, `Level ${board.id} minimum`)
    if (board.id > 12) ok(minimum >= previousMinimum, `Level ${board.id} difficulty order`)
    previousMinimum = minimum
    ok(shortestSolutions >= 1 && shortestSolutions <= phase.maxSolutions, `Level ${board.id} shortest solutions`)
    ok(board.walls.size >= minWalls && board.walls.size <= maxWalls, `Level ${board.id} walls`)
    equal(parcels.filter((parcel) => board.initial[parcel] >= 0).length, phase.parcels, `Level ${board.id} parcels`)
    equal(levels[index].minimum, minimum)
    deepStrictEqual(Object.fromEntries(winning), { ...distances[index] }, `Level ${board.id} distances`)

    const reference = prototypeResults[index] ?? legacyBoards.find(({ currentId }) => currentId === board.id)?.result
    if (reference) deepStrictEqual([minimum, shortestSolutions], reference, `Level ${board.id} prototype result`)
  }
})

test('all generated boards satisfy the movement and wall filters', () => {
  for (const board of boards.slice(12, 40)) {
    const label = `Level ${board.id}`
    equal(board.height, 4, `${label} height`)
    ok(board.width === 5 || (board.id <= 16 && board.width === 4), `${label} width`)
    ok(board.magnets.length >= 6 && board.magnets.length <= 9, `${label} magnet count`)
    const effective = board.magnets.filter((magnet) => pull(board, board.initial, magnet) !== board.initial)
    ok(effective.length >= 2, `${label} effective initial magnets`)

    const route = shortestRoute(board)
    ok(route, `${label} solvability`)
    ok(route.moves.some(({ before, after }) =>
      parcels.filter((parcel) => after[parcel] >= 0 && after[parcel] !== before[parcel]).length >= 2,
    ), `${label} simultaneous movement on the first shortest route`)

    const withoutWalls = shortestRoute({ ...board, walls: new Set() })
    ok(withoutWalls?.minimum !== route.minimum || withoutWalls.shortestSolutions !== route.shortestSolutions,
      `${label} wall influence`)
  }
})

test('manifest validation rejects malformed dimensions, symbols, magnet indices and positions', () => {
  throws(() => parseBoard(1, ['.A.', '..'], ['W1A']), /grid/)
  throws(() => parseBoard(1, ['.A?', '...'], ['W1A']), /grid/)
  throws(() => parseBoard(1, ['.AA', '...'], ['W1A']), /duplicate parcel/)
  throws(() => parseBoard(1, ['...', '...'], ['W1A']), /missing parcel/)
  throws(() => parseBoard(1, ['.A.', '...'], ['W3A']), /magnet index/)
  throws(() => parseBoard(1, ['.A.', '...'], ['W1A', 'W1']), /duplicate magnet position/)
  throws(() => parseBoard(1, ['.A.', '...'], ['W1B']), /dock and parcel mismatch/)
})

test('manifest validation accepts the crate, toggle magnets and one switch with its gate', () => {
  const board = parseBoard(1, ['.AX', 'G.+'], ['W1T', 'S2A', 'E2T'])
  deepStrictEqual(board.initial, { A: 1, B: -1, C: -1, crate: 2, polarity: 0 })
  deepStrictEqual(board.gate, { cell: 3, switch: 5 })
  deepStrictEqual(board.magnets.map(({ id, toggle }) => [id, toggle]), [['E2T', 0], ['S2A', undefined], ['W1T', 1]])
  equal(parseBoard(1, ['.A.', '...'], ['W1A']).initial.polarity, undefined)
})

test('manifest validation rejects extra crates, unpaired or repeated gates, a third toggle and a toggle dock', () => {
  throws(() => parseBoard(1, ['XAX', '...'], ['W1A']), /crate count/)
  throws(() => parseBoard(1, ['GA.', '...'], ['W1A']), /gate without switch/)
  throws(() => parseBoard(1, ['+A.', '...'], ['W1A']), /switch without gate/)
  throws(() => parseBoard(1, ['G+A', 'G+.'], ['W1A']), /gate pair count/)
  throws(() => parseBoard(1, ['.A.', '...'], ['W1T', 'W2T', 'E1T', 'S1A']), /toggle count/)
  throws(() => parseBoard(1, ['.A.', '...'], ['W1AT']), /toggle dock/)
})

// Counts every sequence of effective pulls that first wins after exactly `depth` moves, without the solver's state graph.
function enumerate(board: Board, state: State, depth: number): number {
  if (isWon(state)) return depth === 0 ? 1 : 0
  if (depth === 0) return 0
  let count = 0
  for (const magnet of board.magnets) {
    const next = pull(board, state, magnet)
    if (next !== state) count += enumerate(board, next, depth - 1)
  }
  return count
}

function independentResult(board: Board) {
  for (let depth = 1; depth <= 10; depth++) {
    const count = enumerate(board, board.initial, depth)
    if (count > 0) return [depth, count]
  }
  throw new Error(`Board ${board.id} has no solution within ten moves`)
}

// Results without `result` are checked against the enumeration only; the two given ones were also traced by hand.
const elementBoards = [
  { name: 'crate', grid: ['XA.', '...'], docks: ['W1A', 'S1'], result: [3, 1] },
  { name: 'crate with two parcels', grid: ['.XA', 'B..', '...'], docks: ['W1', 'N3A', 'S1B', 'E2'] },
  { name: 'toggle magnet', grid: ['...', '#B.', '..A'], docks: ['E2A', 'W3B', 'S2T'] },
  { name: 'toggle magnet with a crate', grid: ['..A', '..X', '..#'], docks: ['W3A', 'W2', 'W1', 'S3', 'S2T'] },
  { name: 'switch and gate', grid: ['.+G', '...', '..A'], docks: ['E1A', 'W2', 'S2', 'N2', 'N3'] },
  { name: 'switch held by the crate', grid: ['GA.', '.X+'], docks: ['W1', 'E2', 'W2', 'N1A'], result: [3, 1] },
  { name: 'all three elements', grid: ['XA+', '.G.', '.B.'], docks: ['N2A', 'S3B', 'E2', 'W1', 'E1T'] },
]

test('the solver finds the minimum and the shortest solutions on boards with each new element', () => {
  for (const { name, grid, docks, result } of elementBoards) {
    const board = parseBoard(1, grid, docks)
    const expected = result ?? independentResult(board)
    const solved = solve(board)
    deepStrictEqual([solved.minimum, solved.shortestSolutions], expected, name)
    deepStrictEqual([solved.minimum, solved.shortestSolutions], independentResult(board), `${name} enumeration`)
    const route = shortestRoute(board)
    deepStrictEqual([route?.minimum, route?.shortestSolutions], expected, `${name} route`)
    equal(solved.winning.get(positionKeyOf(board.initial)), solved.minimum, `${name} initial distance`)
  }
})
