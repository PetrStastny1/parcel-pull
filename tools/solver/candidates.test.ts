import { deepStrictEqual, equal, notEqual } from 'node:assert/strict'
import { test } from 'node:test'
import { drawnElementLayouts, elementCandidates, elementProfiles, layoutKey } from './candidates.ts'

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

test('two runs with the same seed draw the same layouts and yield the same candidates', async () => {
  for (const profile of elementProfiles) {
    deepStrictEqual(drawnElementLayouts(profile, 500), drawnElementLayouts(profile, 500), `Seed ${profile.seed}`)
  }
  // Solving is the slow part, so the full candidate stream is compared on the first crate candidates.
  const stream = async () => {
    const candidates = []
    for await (const candidate of elementCandidates(elementProfiles[0], new Set())) {
      candidates.push(candidate)
      if (candidates.length === 2) return candidates
    }
    return candidates
  }
  const first = await stream()
  equal(first.length, 2)
  deepStrictEqual(await stream(), first)
})
