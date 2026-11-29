import { deepStrictEqual, equal, strictEqual } from 'node:assert/strict'
import { test } from 'node:test'
import { parseBoard } from '../../levels/boards.ts'
import { levels, loadDistances } from '../../levels/index.ts'
import { isGateOpen, isRepelling, isWon, moveLimit, positionKey, pull, stars } from './game.ts'

test('a parcel advances one cell and takes a separate pull to deliver', () => {
  const board = parseBoard(1, ['.A.', '...'], ['W1A'])
  const magnet = board.magnets[0]
  const atDock = pull(board, board.initial, magnet)

  deepStrictEqual(atDock, { A: 0, B: -1, C: -1 })
  equal(isWon(atDock), false)
  deepStrictEqual(board.initial, { A: 1, B: -1, C: -1 })

  const delivered = pull(board, atDock, magnet)
  deepStrictEqual(delivered, { A: -1, B: -1, C: -1 })
  equal(isWon(delivered), true)
  strictEqual(pull(board, delivered, magnet), delivered)
})

test('adjacent parcels advance together into cells vacated during the same pull', () => {
  const board = parseBoard(1, ['.ABC', '....'], ['W1', 'S1A', 'S2B', 'S3C'])

  deepStrictEqual(pull(board, board.initial, board.magnets[3]), { A: 0, B: 1, C: 2 })
})

test('walls block movement in their segment and leave the other segments active', () => {
  const board = parseBoard(1, ['.A#B.', '....C'], ['W1', 'N1A', 'E1B', 'E2C'])

  deepStrictEqual(pull(board, board.initial, board.magnets[3]), { A: 0, B: 3, C: 9 })
})

test('an occupied dock edge blocks the wrong parcel and its adjacent parcels', () => {
  const board = parseBoard(1, ['BA.', '...'], ['W1A', 'S1B'])
  const positions = board.initial

  strictEqual(pull(board, positions, board.magnets[1]), positions)
})

test('delivery frees the edge cell and a completed dock still acts as a magnet', () => {
  const board = parseBoard(1, ['AB.C', '....'], ['W1A', 'S1B', 'S2C'])
  const dock = board.magnets[2]
  const afterDelivery = pull(board, board.initial, dock)
  const afterNextPull = pull(board, afterDelivery, dock)

  deepStrictEqual(afterDelivery, { A: -1, B: 0, C: 2 })
  deepStrictEqual(afterNextPull, { A: -1, B: 0, C: 1 })
  strictEqual(pull(board, afterNextPull, dock), afterNextPull)
})

test('the published blocked route is dead and the preceding state remains solvable', async () => {
  const level = levels[2]
  const distances = await loadDistances(level)
  const bothMoved = pull(level, level.initial, level.magnets[3])
  const blocked = pull(level, bothMoved, level.magnets[0])

  deepStrictEqual(bothMoved, { A: 8, B: 7, C: -1 })
  equal(distances[positionKey(bothMoved)] !== undefined, true)
  equal(distances[positionKey(blocked)] !== undefined, false)
  equal(isWon(blocked), false)
})

test('stars use the three documented thresholds', () => {
  const level = levels[0]
  deepStrictEqual([2, 3, 4, 5].map((moves) => stars(level, moves)), [3, 2, 2, 1])
})

test('the move limit adds a reserve that shrinks across the campaign', () => {
  const reserve = (id: number) => moveLimit(levels[id - 1]) - levels[id - 1].minimum
  deepStrictEqual([1, 5, 6, 20, 21, 30, 31, 40].map(reserve), [4, 4, 3, 3, 2, 2, 1, 1])
  equal(moveLimit(levels[0]), 6)
  equal(moveLimit(levels[39]), 23)
})

test('a crate is pulled like a parcel and blocks the parcels behind it', () => {
  const board = parseBoard(1, ['.XA', '...'], ['W1', 'S3A'])
  const west = board.magnets.find(({ id }) => id === 'W1')!
  const pulled = pull(board, board.initial, west)

  deepStrictEqual(pulled, { A: 1, B: -1, C: -1, crate: 0 })
  strictEqual(pull(board, pulled, west), pulled)
})

test('a crate in the edge cell never leaves the board, not even at a dock with a symbol', () => {
  const dock = parseBoard(1, ['XA.', '...'], ['W1A'])
  strictEqual(pull(dock, dock.initial, dock.magnets[0]), dock.initial)

  const neutral = parseBoard(1, ['X..', '.A.'], ['W1', 'S2A'])
  const west = neutral.magnets.find(({ id }) => id === 'W1')!
  strictEqual(pull(neutral, neutral.initial, west), neutral.initial)
})

test('a pull that moves only the crate is effective', () => {
  const board = parseBoard(1, ['.X.', 'A..'], ['W1', 'W2A'])
  const west = board.magnets.find(({ id }) => id === 'W1')!

  deepStrictEqual(pull(board, board.initial, west), { A: 3, B: -1, C: -1, crate: 0 })
})

test('a toggle magnet repels from the opposite edge and pieces chain into vacated cells', () => {
  const board = parseBoard(1, ['.AX.', '....'], ['W1T', 'S2A'])
  const toggle = board.magnets.find(({ id }) => id === 'W1T')!
  const attracted = pull(board, board.initial, toggle)
  deepStrictEqual(attracted, { A: 0, B: -1, C: -1, crate: 1, polarity: 1 })
  equal(isRepelling(attracted, toggle), true)

  deepStrictEqual(pull(board, attracted, toggle), { A: 1, B: -1, C: -1, crate: 2, polarity: 0 })
})

test('repelling never pushes a piece off the opposite edge, even into a dock with its symbol', () => {
  const crate = parseBoard(1, ['.AX.', '....'], ['W1T', 'S2A'])
  const atEdge = { A: 2, B: -1, C: -1, crate: 3, polarity: 1 }
  strictEqual(pull(crate, atEdge, crate.magnets.find(({ id }) => id === 'W1T')!), atEdge)

  const dock = parseBoard(1, ['...A', '....'], ['W1T', 'E1A'])
  const facingDock = { A: 3, B: -1, C: -1, polarity: 1 }
  strictEqual(pull(dock, facingDock, dock.magnets.find(({ id }) => id === 'W1T')!), facingDock)
})

test('repelling stops at a wall, a crate and a closed gate', () => {
  const wall = parseBoard(1, ['.A#.', '....'], ['W1T', 'S2A'])
  const beforeWall = { ...wall.initial, polarity: 1 }
  strictEqual(pull(wall, beforeWall, wall.magnets.find(({ id }) => id === 'W1T')!), beforeWall)

  const crate = parseBoard(1, ['.AX', '...'], ['W1T', 'S2A'])
  const beforeCrate = { ...crate.initial, polarity: 1 }
  strictEqual(pull(crate, beforeCrate, crate.magnets.find(({ id }) => id === 'W1T')!), beforeCrate)

  const gate = parseBoard(1, ['.AG', 'X.+'], ['W1T', 'S2A'])
  const toggle = gate.magnets.find(({ id }) => id === 'W1T')!
  const closed = { ...gate.initial, polarity: 1 }
  strictEqual(pull(gate, closed, toggle), closed)
  const open = { ...closed, crate: 5 }
  deepStrictEqual(pull(gate, open, toggle), { A: 2, B: -1, C: -1, crate: 5, polarity: 0 })
})

test('the gate state comes from the switch at the start of the pull and stays fixed during it', () => {
  const board = parseBoard(1, ['GB+A', '....'], ['W1', 'S2B', 'S4A'])
  const west = board.magnets.find(({ id }) => id === 'W1')!
  const switchTaken = pull(board, board.initial, west)
  deepStrictEqual(switchTaken, { A: 2, B: 1, C: -1 })
  equal(isGateOpen(board, switchTaken), true)

  const throughGate = pull(board, switchTaken, west)
  deepStrictEqual(throughGate, { A: 1, B: 0, C: -1 })
  equal(isGateOpen(board, throughGate), false)
})

test('a crate on the switch opens the gate, a closed gate releases its piece and delivery wins beside the crate', () => {
  const board = parseBoard(1, ['GA.', '.X+'], ['W1', 'E1', 'E2', 'W2', 'N1A'])
  const magnet = (id: string) => board.magnets.find((candidate) => candidate.id === id)!
  strictEqual(pull(board, board.initial, magnet('W1')), board.initial)

  const switchHeld = pull(board, board.initial, magnet('E2'))
  deepStrictEqual(switchHeld, { A: 1, B: -1, C: -1, crate: 5 })
  const inGate = pull(board, switchHeld, magnet('W1'))
  deepStrictEqual(inGate, { A: 0, B: -1, C: -1, crate: 5 })
  const closedAgain = pull(board, inGate, magnet('W2'))
  deepStrictEqual(closedAgain, { A: 0, B: -1, C: -1, crate: 4 })
  equal(isGateOpen(board, closedAgain), false)

  deepStrictEqual(pull(board, closedAgain, magnet('E1')), { A: 1, B: -1, C: -1, crate: 4 })
  const delivered = pull(board, closedAgain, magnet('N1A'))
  deepStrictEqual(delivered, { A: -1, B: -1, C: -1, crate: 4 })
  equal(isWon(delivered), true)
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
