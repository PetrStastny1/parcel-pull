import { deepStrictEqual, equal, ok, throws } from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { isWon, positionKey as positionKeyOf, pull } from '../../src/game/logic/game.ts'
import type { Board, State } from '../../src/game/logic/game.ts'
import { boards, parseBoard } from '../../src/levels/boards.ts'
import { shortestRoute, solve } from './solve.ts'

test('every board has its own distance table within 100 kB gzip and no table is left over', () => {
  const directory = new URL('../../src/levels/distances/', import.meta.url)
  deepStrictEqual(readdirSync(directory).sort(), boards.map(({ id }) => `${id}.json`).sort())
  for (const name of readdirSync(directory)) {
    const size = gzipSync(readFileSync(new URL(name, directory))).byteLength
    ok(size <= 100_000, `Table ${name} is ${size} bytes gzip`)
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
  { name: 'crate', grid: ['XA.', '...'], docks: ['W1A', 'S1'], result: [2, 1] },
  { name: 'crate with two parcels', grid: ['B..', '...', 'AX.'], docks: ['E3A', 'E2B', 'N3', 'S1'] },
  { name: 'toggle magnet', grid: ['#..', '.AB', '...'], docks: ['N3A', 'N2B', 'E1T', 'W2'] },
  { name: 'toggle magnet with a crate', grid: ['..A', '..X', '..#'], docks: ['W3A', 'W2', 'W1', 'S3', 'S2T'] },
  { name: 'switch and gate', grid: ['BG.', '..+', 'A..'], docks: ['W1A', 'N3B', 'S1', 'E3', 'E2'] },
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
