import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseBoard } from '../levels/boards.ts'
import { freshRun, moveRun, undoRun } from './run.ts'

const shuttle = { ...parseBoard(2, ['..A', '...'], ['W1', 'E1', 'S1A']), minimum: 2 }
const [east, dock, west] = ['E1', 'S1A', 'W1'].map((id) => shuttle.magnets.find((magnet) => magnet.id === id)!)

test('counts a simultaneous move as one turn and an ineffective move as none', () => {
  const level = { ...parseBoard(3, ['BA..', '....'], ['E1', 'S4A', 'S3B']), minimum: 3 }
  const initial = freshRun(level)
  const [pullEast, emptyDock] = ['E1', 'S4A'].map((id) => level.magnets.find((magnet) => magnet.id === id)!)

  assert.equal(moveRun(level, initial, emptyDock), initial)
  const next = moveRun(level, initial, pullEast)
  assert.deepEqual(next.positions, { A: 2, B: 1, C: -1 })
  assert.deepEqual(next.history, [initial.positions])
  assert.deepEqual(undoRun(next), initial)
  assert.equal(undoRun(initial), initial)
})

test('recognizes delivery as a win, undoes it and clears prior turns on restart', () => {
  const initial = freshRun(shuttle)
  // Each pull moves the parcel one cell: two to the west, one into the dock lane, one into the dock.
  const moved = moveRun(shuttle, moveRun(shuttle, moveRun(shuttle, initial, west), west), dock)
  const won = moveRun(shuttle, moved, dock)

  assert.equal(moved.won, false)
  assert.equal(won.won, true)
  assert.equal(won.history.length, 4)
  assert.deepEqual(undoRun(won), moved)
  assert.deepEqual(freshRun(shuttle), initial)
})

test('has no move limit: the run keeps counting turns far beyond the old limit and Undo returns each one', () => {
  let run = freshRun(shuttle)
  for (let turn = 0; turn < 40; turn++) run = moveRun(shuttle, run, turn % 2 ? east : west)
  assert.equal(run.history.length, 40)
  assert.equal(run.won, false)
  assert.deepEqual(Object.keys(run).sort(), ['history', 'level', 'positions', 'won'])
  assert.equal(undoRun(run).history.length, 39)
})

test('a winning move after many turns is a win', () => {
  let run = freshRun(shuttle)
  for (let turn = 0; turn < 10; turn++) run = moveRun(shuttle, run, turn % 2 ? east : west)
  assert.deepEqual(run.positions, shuttle.initial)
  for (const magnet of [west, west, dock, dock]) run = moveRun(shuttle, run, magnet)
  assert.equal(run.won, true)
  assert.equal(run.history.length, 14)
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
