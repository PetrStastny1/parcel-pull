import { equal, ok } from 'node:assert/strict'
import { test } from 'node:test'
import { parseBoard } from '../../src/levels/boards.ts'
import { difficultyOf, isTrivial, simulations } from './difficulty.ts'

const measure = (grid: string[], docks: string[]) => difficultyOf(parseBoard(1, grid, docks))

test('a stop against another parcel counts only when the solution needs it', () => {
  equal(measure(['B..A', '....'], ['W1', 'S2A', 'S1B']).stopper, true)
  // Both parcels go straight to their docks.
  equal(measure(['B..A', '....'], ['W1', 'S1B', 'S4A']).stopper, false)
  // A crate is not a parcel.
  equal(measure(['X..A', '....'], ['W1', 'S2A']).stopper, false)
})

test('a tempting wrong move delivers or enters the dock lane and loses the win', () => {
  // Delivering B at once leaves nothing to stop A in the second column.
  const delivering = measure(['B..A', '....'], ['W1', 'S2A', 'S1B'])
  equal(delivering.wrongMoves, 1)
  equal(delivering.toggleWrongMoves, 0)
  equal(measure(['..A', '...'], ['W1', 'S1A']).wrongMoves, 0)
  // Leaving the only column of the dock loses as well, but it does not tempt anybody.
  equal(measure(['A..', '...'], ['E1', 'S1A']).wrongMoves, 0)
})

test('the greedy player always wins a straight delivery and repeats its result', () => {
  equal(measure(['..A', '...'], ['W1A']).greedyWins, simulations)
  const trap = measure(['B..A', '....'], ['W1', 'S2A', 'S1B'])
  equal(trap.greedyWins, 0)
  equal(measure(['B..A', '....'], ['W1', 'S2A', 'S1B']).greedyWins, trap.greedyWins)
})

test('a level is trivial below its minimum, without a wrong move or when the greedy player wins half of the time', () => {
  const difficulty = { ...measure(['B..A', '....'], ['W1', 'S2A', 'S1B']), parcels: 2, minimum: 5, wrongMoves: 1, greedyWins: 99 }
  ok(!isTrivial(10, difficulty))
  ok(isTrivial(10, { ...difficulty, minimum: 4 }))
  ok(!isTrivial(9, { ...difficulty, minimum: 4 }))
  ok(isTrivial(10, { ...difficulty, wrongMoves: 0 }))
  ok(isTrivial(10, { ...difficulty, greedyWins: 100 }))
})
