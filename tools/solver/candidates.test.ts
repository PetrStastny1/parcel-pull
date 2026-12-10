import { deepStrictEqual, equal, notDeepStrictEqual, notEqual, ok } from 'node:assert/strict'
import { test } from 'node:test'
import { worlds } from './campaign.ts'
import { drawLayout, layoutKey, worldCandidates } from './candidates.ts'

test('recognizes rotated, reflected, and relabeled layouts together with their docks', () => {
  const original = { grid: ['.A.', '.#B'], docks: ['N1', 'W1A', 'E2B'] }
  const rotated = { grid: ['..', '#A', 'B.'], docks: ['E1', 'N2A', 'S1B'] }
  const reflectedAndRelabeled = { grid: ['.B.', 'A#.'], docks: ['W2A', 'N3', 'E1B'] }

  equal(layoutKey(original), layoutKey(rotated))
  equal(layoutKey(original), layoutKey(reflectedAndRelabeled))
  notEqual(layoutKey(original), layoutKey({ ...original, docks: ['N2', 'W1A', 'E2B'] }))
})

test('keys the crate, switch, gate and toggle magnets under rotation and reflection', () => {
  const original = { grid: ['XA+', '.#G'], docks: ['N1T', 'W1A', 'E2'] }
  const rotated = { grid: ['.X', '#A', 'G+'], docks: ['E1T', 'N2A', 'S1'] }
  const reflected = { grid: ['+AX', 'G#.'], docks: ['N3T', 'E1A', 'W2'] }

  equal(layoutKey(original), layoutKey(rotated))
  equal(layoutKey(original), layoutKey(reflected))
  notEqual(layoutKey(original), layoutKey({ ...original, grid: ['.AX', '+#G'] }))
  notEqual(layoutKey(original), layoutKey({ ...original, grid: ['XAG', '.#+'] }))
  notEqual(layoutKey(original), layoutKey({ ...original, docks: ['N1', 'W1A', 'E2T'] }))
  notEqual(layoutKey(original), layoutKey({ ...original, docks: ['N1', 'W1A', 'E2'] }))
})

test('the same attempt always draws the same layout and candidate', () => {
  for (const world of worlds) {
    for (const attempt of [1, 2, 4_000_000]) deepStrictEqual(drawLayout(world, attempt), drawLayout(world, attempt))
    notDeepStrictEqual(drawLayout(world, 1), drawLayout(world, 2))
  }
  const candidates = worldCandidates(worlds[0], 1, 20_000)
  ok(candidates.length > 0)
  deepStrictEqual(worldCandidates(worlds[0], 1, 20_000), candidates)
})
