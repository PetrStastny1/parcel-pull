import assert from 'node:assert/strict'
import { test } from 'node:test'
import { levels } from '../levels/index.ts'
import { parseBoard } from '../levels/boards.ts'
import { freshRun, moveRun, undoRun } from './run.ts'

test('counts a simultaneous move as one turn and an ineffective move as none', () => {
  const level = levels[2]
  const initial = freshRun(level)
  const northDock = level.magnets.find(({ id }) => id === 'N3A')!
  const eastDock = level.magnets.find(({ id }) => id === 'E3B')!

  assert.equal(moveRun(level, initial, northDock), initial)
  const next = moveRun(level, initial, eastDock)
  assert.deepEqual(next.positions, { A: 8, B: 7, C: -1 })
  assert.deepEqual(next.history, [initial.positions])
  assert.deepEqual(undoRun(next), initial)
  assert.equal(undoRun(initial), initial)
})

test('recognizes delivery as a win, undoes it and clears prior turns on restart', () => {
  const level = levels[0]
  const [dock] = level.magnets
  const initial = freshRun(level)
  const moved = moveRun(level, initial, dock)
  const won = moveRun(level, moved, dock)

  assert.equal(moved.won, false)
  assert.equal(won.won, true)
  assert.equal(won.history.length, 2)
  assert.deepEqual(undoRun(won), moved)
  assert.deepEqual(freshRun(level), initial)
})

test('has no move limit: the run keeps counting turns far beyond the old limit and Undo returns each one', () => {
  const level = levels[0]
  const dock = level.magnets.find(({ id }) => id === 'W1A')!
  const away = { ...dock, id: 'test-east', parcel: undefined, lane: [2, 1, 0] }
  let run = freshRun(level)

  for (let turn = 0; turn < 40; turn++) run = moveRun(level, run, turn % 2 ? dock : away)
  assert.equal(run.history.length, 40)
  assert.equal(run.won, false)
  assert.deepEqual(Object.keys(run).sort(), ['history', 'level', 'positions', 'won'])
  assert.equal(undoRun(run).history.length, 39)
})

test('a winning move after many turns is a win', () => {
  const level = levels[0]
  const dock = level.magnets[0]
  const away = { ...dock, id: 'test-east', parcel: undefined, lane: [2, 1, 0] }
  let run = freshRun(level)
  for (let turn = 0; turn < 10; turn++) run = moveRun(level, run, turn % 2 ? dock : away)
  assert.deepEqual(run.positions, level.initial)
  run = moveRun(level, moveRun(level, run, dock), dock)
  assert.equal(run.won, true)
  assert.equal(run.history.length, 12)
})

test('a toggle flips only on effective pulls, Undo restores polarity and Restart resets it', () => {
  const level = { ...parseBoard(41, ['.AX.', '....'], ['W1T', 'S2A']), minimum: 3 }
  const toggle = level.magnets.find(({ id }) => id === 'W1T')!
  const initial = freshRun(level)
  const attracted = moveRun(level, initial, toggle)
  assert.deepEqual(attracted.positions, { A: 0, B: -1, C: -1, crate: 1, polarity: 1 })
  const repelled = moveRun(level, attracted, toggle)
  assert.deepEqual(repelled.positions, { A: 1, B: -1, C: -1, crate: 2, polarity: 0 })
  assert.equal(repelled.history.length, 2)

  const blockedRepel = { ...repelled, positions: { A: 2, B: -1, C: -1, crate: 3, polarity: 1 } }
  assert.equal(moveRun(level, blockedRepel, toggle), blockedRepel)

  assert.deepEqual(undoRun(repelled), attracted)
  assert.deepEqual(undoRun(undoRun(repelled)).positions, level.initial)
  assert.deepEqual(freshRun(level).positions, { A: 1, B: -1, C: -1, crate: 2, polarity: 0 })
})

test('a pull that moves only the crate counts as a move and wins leave the crate on the board', () => {
  const level = { ...parseBoard(41, ['XA.', '...'], ['W1A', 'S1']), minimum: 3 }
  const [south, dock] = ['S1', 'W1A'].map((id) => level.magnets.find((magnet) => magnet.id === id)!)
  const crateOnly = moveRun(level, freshRun(level), south)
  assert.deepEqual(crateOnly.positions, { A: 1, B: -1, C: -1, crate: 3 })
  assert.equal(crateOnly.history.length, 1)
  const won = moveRun(level, moveRun(level, crateOnly, dock), dock)
  assert.equal(won.won, true)
  assert.equal(won.positions.crate, 3)
})
