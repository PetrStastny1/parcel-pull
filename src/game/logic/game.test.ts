import { deepStrictEqual, equal, strictEqual } from 'node:assert/strict'
import { test } from 'node:test'
import { parseBoard } from '../../levels/boards.ts'
import { isGateOpen, isRepelling, isWon, moveLimit, positionKey, pull, stars } from './game.ts'
import type { Board, Level } from './game.ts'

function magnetOf(board: Board, id: string) {
  const magnet = board.magnets.find((candidate) => candidate.id === id)
  if (!magnet) throw new Error(`Missing magnet ${id}`)
  return magnet
}

test('one pull carries a parcel across its lane and delivers it at its dock', () => {
  const board = parseBoard(1, ['....A', '.....'], ['W1A'])
  const dock = magnetOf(board, 'W1A')
  const delivered = pull(board, board.initial, dock)

  deepStrictEqual(delivered, { A: -1, B: -1, C: -1 })
  equal(isWon(delivered), true)
  deepStrictEqual(board.initial, { A: 4, B: -1, C: -1 })
  strictEqual(pull(board, delivered, dock), delivered)
})

test('a parcel standing at its dock is delivered by the pull', () => {
  const board = parseBoard(1, ['A..', '...'], ['W1A'])
  equal(isWon(pull(board, board.initial, magnetOf(board, 'W1A'))), true)
})

test('a neutral magnet carries a parcel to the edge and keeps it there', () => {
  const board = parseBoard(1, ['...A', '....'], ['W1', 'S1A'])
  const west = magnetOf(board, 'W1')
  const atEdge = pull(board, board.initial, west)

  deepStrictEqual(atEdge, { A: 0, B: -1, C: -1 })
  strictEqual(pull(board, atEdge, west), atEdge)
})

test('pulls from all four sides slide along their own lane only', () => {
  const board = parseBoard(1, ['.B..', '.A..', '....'], ['N1A', 'S1B', 'N2', 'E2', 'S2', 'W2'])
  const after = (id: string) => pull(board, board.initial, magnetOf(board, id))

  strictEqual(after('N2'), board.initial)
  deepStrictEqual(after('E2'), { A: 7, B: 1, C: -1 })
  deepStrictEqual(after('S2'), { A: 9, B: 5, C: -1 })
  deepStrictEqual(after('W2'), { A: 4, B: 1, C: -1 })
})

test('two parcels in a lane stop one behind the other in their order', () => {
  const board = parseBoard(1, ['..A.B', '.....'], ['W1', 'E1', 'S1A', 'S2B'])

  deepStrictEqual(pull(board, board.initial, magnetOf(board, 'W1')), { A: 0, B: 1, C: -1 })
  deepStrictEqual(pull(board, board.initial, magnetOf(board, 'E1')), { A: 3, B: 4, C: -1 })
})

test('a delivered parcel lets the next one slide to the edge in the same pull', () => {
  const board = parseBoard(1, ['.A.B.', '.....'], ['W1A', 'S1B'])
  deepStrictEqual(pull(board, board.initial, magnetOf(board, 'W1A')), { A: -1, B: 0, C: -1 })
})

test('two deliveries through one lane take the two docks at its ends', () => {
  const board = parseBoard(1, ['.A.B.', '.....'], ['W1A', 'E1B'])
  const first = pull(board, board.initial, magnetOf(board, 'W1A'))
  deepStrictEqual(first, { A: -1, B: 0, C: -1 })
  equal(isWon(pull(board, first, magnetOf(board, 'E1B'))), true)
})

test('the parcel of another colour stops at the dock and holds the matching one behind it', () => {
  const board = parseBoard(1, ['.B.A', '....'], ['W1A', 'S1B'])
  const dock = magnetOf(board, 'W1A')
  const blocked = pull(board, board.initial, dock)

  deepStrictEqual(blocked, { A: 1, B: 0, C: -1 })
  strictEqual(pull(board, blocked, dock), blocked)
})

test('a completed dock still pulls and never takes another colour', () => {
  const board = parseBoard(1, ['A.B', '..C'], ['W1A', 'S1B', 'S2C'])
  const west = magnetOf(board, 'W1A')
  const delivered = pull(board, board.initial, west)
  deepStrictEqual(delivered, { A: -1, B: 0, C: 5 })
  strictEqual(pull(board, delivered, west), delivered)
})

test('a wall stops the pieces behind it and the pieces in front of it still slide', () => {
  const board = parseBoard(1, ['.A#.B', '.....'], ['W1', 'S1A', 'S2B'])
  deepStrictEqual(pull(board, board.initial, magnetOf(board, 'W1')), { A: 0, B: 3, C: -1 })
})

test('a wall in front of the dock blocks the delivery', () => {
  const board = parseBoard(1, ['#.A', '...'], ['W1A'])
  const west = magnetOf(board, 'W1A')
  const atWall = pull(board, board.initial, west)
  deepStrictEqual(atWall, { A: 1, B: -1, C: -1 })
  strictEqual(pull(board, atWall, west), atWall)
})

test('an empty lane makes the pull ineffective', () => {
  const board = parseBoard(1, ['.A.', '...'], ['W2', 'S2A'])
  strictEqual(pull(board, board.initial, magnetOf(board, 'W2')), board.initial)
})

test('a crate slides like a parcel, holds the parcels behind it and never leaves at a dock', () => {
  const board = parseBoard(1, ['..X.A', '.....'], ['W1A', 'E1'])
  const dock = magnetOf(board, 'W1A')
  const pulled = pull(board, board.initial, dock)

  deepStrictEqual(pulled, { A: 1, B: -1, C: -1, crate: 0 })
  strictEqual(pull(board, pulled, dock), pulled)
  deepStrictEqual(pull(board, pulled, magnetOf(board, 'E1')), { A: 4, B: -1, C: -1, crate: 3 })
})

test('a pull that moves only the crate is effective', () => {
  const board = parseBoard(1, ['..X.', 'A...'], ['W1', 'W2A'])
  deepStrictEqual(pull(board, board.initial, magnetOf(board, 'W1')), { A: 4, B: -1, C: -1, crate: 0 })
})

test('a toggle magnet pulls first and then pushes across the whole lane', () => {
  const board = parseBoard(1, ['...A.', '.....'], ['W1T', 'S2A'])
  const toggle = magnetOf(board, 'W1T')
  const attracted = pull(board, board.initial, toggle)
  deepStrictEqual(attracted, { A: 0, B: -1, C: -1, polarity: 1 })
  equal(isRepelling(attracted, toggle), true)

  deepStrictEqual(pull(board, attracted, toggle), { A: 4, B: -1, C: -1, polarity: 0 })
})

test('repelled pieces stop one before the other at the opposite edge', () => {
  const board = parseBoard(1, ['AX..B', '.....'], ['W1T', 'S2A', 'S3B'])
  deepStrictEqual(pull(board, { ...board.initial, polarity: 1 }, magnetOf(board, 'W1T')),
    { A: 2, B: 4, C: -1, crate: 3, polarity: 0 })
})

test('an ineffective pull keeps the polarity and other magnets never change it', () => {
  const board = parseBoard(1, ['A...', '....'], ['W1T', 'E1', 'S2A'])
  const toggle = magnetOf(board, 'W1T')
  strictEqual(pull(board, board.initial, toggle), board.initial)
  deepStrictEqual(pull(board, board.initial, magnetOf(board, 'E1')), { A: 3, B: -1, C: -1, polarity: 0 })

  const repelling = { A: 3, B: -1, C: -1, polarity: 1 }
  strictEqual(pull(board, repelling, toggle), repelling)
})

test('two toggle magnets keep their own polarity', () => {
  const board = parseBoard(1, ['..A', '...'], ['W1T', 'N1T', 'S2A'])
  const pulled = pull(board, board.initial, magnetOf(board, 'W1T'))
  deepStrictEqual(pulled, { A: 0, B: -1, C: -1, polarity: 2 })
  equal(isRepelling(pulled, magnetOf(board, 'W1T')), true)
  equal(isRepelling(pulled, magnetOf(board, 'N1T')), false)
})

test('repelling never delivers, not even into the matching dock on the opposite edge', () => {
  const board = parseBoard(1, ['A...', '....'], ['W1T', 'E1A'])
  const toggle = magnetOf(board, 'W1T')
  const pushed = pull(board, { ...board.initial, polarity: 1 }, toggle)
  deepStrictEqual(pushed, { A: 3, B: -1, C: -1, polarity: 0 })

  const atDock = { ...pushed, polarity: 1 }
  strictEqual(pull(board, atDock, toggle), atDock)
})

test('repelling stops at a wall and at a closed gate, and passes an open gate', () => {
  const wall = parseBoard(1, ['A..#.', '.....'], ['W1T', 'S2A'])
  deepStrictEqual(pull(wall, { ...wall.initial, polarity: 1 }, magnetOf(wall, 'W1T')),
    { A: 2, B: -1, C: -1, polarity: 0 })

  const gate = parseBoard(1, ['A.G.', '+.X.'], ['W1T', 'W2', 'S2A'])
  const closed = { ...gate.initial, polarity: 1 }
  deepStrictEqual(pull(gate, closed, magnetOf(gate, 'W1T')), { A: 1, B: -1, C: -1, crate: 6, polarity: 0 })
  deepStrictEqual(pull(gate, { ...closed, crate: 4 }, magnetOf(gate, 'W1T')),
    { A: 3, B: -1, C: -1, crate: 4, polarity: 0 })
})

test('a closed gate stops a slide in front of it and an open gate lets it through', () => {
  const board = parseBoard(1, ['.G..A', '+...X'], ['W1', 'W2', 'S1A'])
  const west = magnetOf(board, 'W1')
  equal(isGateOpen(board, board.initial), false)
  deepStrictEqual(pull(board, board.initial, west), { A: 2, B: -1, C: -1, crate: 9 })

  const held = pull(board, board.initial, magnetOf(board, 'W2'))
  equal(isGateOpen(board, held), true)
  deepStrictEqual(pull(board, held, west), { A: 0, B: -1, C: -1, crate: 5 })
})

test('a piece leaves a closed gate, the next one does not enter it', () => {
  const board = parseBoard(1, ['..G.B', '+..A.'], ['W1', 'S2A', 'S3B'])
  const inGate = { A: 2, B: 4, C: -1 }
  deepStrictEqual(pull(board, inGate, magnetOf(board, 'W1')), { A: 0, B: 3, C: -1 })
})

test('a parcel in a closed gate at its dock is delivered and the one behind it stays out of the gate', () => {
  const board = parseBoard(1, ['G..B', '+.A.'], ['W1A', 'S2B'])
  const inGate = { A: 0, B: 3, C: -1 }
  deepStrictEqual(pull(board, inGate, magnetOf(board, 'W1A')), { A: -1, B: 1, C: -1 })
})

test('the gate keeps its state through the pull that takes or leaves the switch', () => {
  const leaving = parseBoard(1, ['.G+B', 'A...'], ['W1', 'S2A', 'S3B'])
  const held = { A: 2, B: 3, C: -1 }
  const passed = pull(leaving, held, magnetOf(leaving, 'W1'))
  deepStrictEqual(passed, { A: 0, B: 1, C: -1 })
  equal(isGateOpen(leaving, passed), false)

  const taking = parseBoard(1, ['+AGB', '....'], ['W1', 'S2A', 'S3B'])
  const taken = pull(taking, taking.initial, magnetOf(taking, 'W1'))
  deepStrictEqual(taken, { A: 0, B: 3, C: -1 })
  equal(isGateOpen(taking, taken), true)
  deepStrictEqual(pull(taking, taken, magnetOf(taking, 'W1')), { A: 0, B: 1, C: -1 })
})

test('the last delivery wins even when a crate stays on the board', () => {
  const board = parseBoard(1, ['.AX', '...'], ['W1A'])
  const delivered = pull(board, board.initial, magnetOf(board, 'W1A'))
  deepStrictEqual(delivered, { A: -1, B: -1, C: -1, crate: 0 })
  equal(isWon(delivered), true)
})

const level = (id: number, minimum: number): Level => ({ ...parseBoard(id, ['.A.', '...'], ['W1A']), minimum })

test('stars use the three documented thresholds', () => {
  deepStrictEqual([4, 5, 6, 7, 8].map((moves) => stars(level(1, 5), moves)), [3, 3, 2, 2, 1])
})

test('the move limit adds a reserve that shrinks across the campaign', () => {
  deepStrictEqual([1, 5, 6, 20, 21, 30, 31, 40].map((id) => moveLimit(level(id, 5)) - 5), [4, 4, 3, 3, 2, 2, 1, 1])
})

test('state keys add the crate and polarity and keep the keys of boards without them', () => {
  const plain = { A: 3, B: 0, C: -1 }
  equal(positionKey(plain), (((3 + 1) * 21 + 0 + 1) * 21 + 0).toString(36))
  const keys = new Set([
    positionKey(plain),
    positionKey({ ...plain, crate: 5 }),
    positionKey({ ...plain, crate: 6 }),
    positionKey({ ...plain, crate: 5, polarity: 1 }),
    positionKey({ ...plain, crate: 5, polarity: 2 }),
    positionKey({ ...plain, polarity: 3 }),
  ])
  equal(keys.size, 6)
})
