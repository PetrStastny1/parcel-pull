import assert from 'node:assert/strict'
import { test } from 'node:test'
import { legacyLevelIds, levels } from '../levels/index.ts'
import { parseBoard } from '../levels/boards.ts'
import { moveLimit } from './logic/game.ts'
import { freshRun, moveRun, undoRun } from './run.ts'
import { readProgress, writeProgress } from './storage.ts'

const saved = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => { saved.set(key, value) },
    removeItem: (key: string) => { saved.delete(key) },
  },
})

const level = levels[0]
const results = { 1: { moves: 2, stars: 3 } }

function load(used: number, flags: object = {}) {
  const positions = level.initial
  const run = { level: 1, positions, history: Array.from({ length: used }, () => positions), won: false, ...flags }
  saved.set('parcel-pull.progress', JSON.stringify({ version: 2, sound: true, hints: 0, results, run }))
  return readProgress(levels, legacyLevelIds).progress
}

test('keeps a run that used exactly its move limit, with or without the bonus', () => {
  assert.equal(load(moveLimit(level)).run?.history.length, moveLimit(level))
  assert.deepEqual(load(moveLimit(level)).run?.bonus, false)
  const extended = load(moveLimit(level) + 5, { bonus: true, bonusRequested: true }).run
  assert.equal(extended?.history.length, moveLimit(level) + 5)
  assert.equal(extended?.bonus, true)
})

test('drops a run longer than its limit but keeps completed results', () => {
  const progress = load(moveLimit(level) + 1)
  assert.equal(progress.run, undefined)
  assert.deepEqual(progress.results, results)
  assert.equal(load(moveLimit(level) + 6, { bonus: true, bonusRequested: true }).run, undefined)
})

test('rejects a bonus that was never requested', () => {
  assert.equal(load(1, { bonus: true }).run, undefined)
})

// Level 101 has no distance table, so these reads also show that validation needs only the board and its minimum.
const crateLevel = { ...parseBoard(101, ['.AX.', '#...'], ['W1T', 'S2A', 'E2T']), minimum: 3 }
const campaign = [...levels, crateLevel]
const unlocked = Object.fromEntries(levels.map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))

function loadCrateRun(positions: object, history: object[] = []) {
  const run = { level: 101, positions, history, won: false }
  saved.set('parcel-pull.progress', JSON.stringify({ version: 2, sound: true, hints: 0, results: unlocked, run }))
  return readProgress(campaign, legacyLevelIds).progress.run
}

test('saves and restores a run with a crate and toggle polarity', async () => {
  saved.set('parcel-pull.progress', JSON.stringify({ version: 2, sound: true, hints: 0, results: unlocked }))
  const toggle = crateLevel.magnets.find(({ id }) => id === 'W1T')!
  const run = moveRun(crateLevel, freshRun(crateLevel), toggle)
  assert.deepEqual(run.positions, { A: 0, B: -1, C: -1, crate: 1, polarity: 2 })
  await writeProgress(campaign, legacyLevelIds, readProgress(campaign, legacyLevelIds).progress, { run })

  const restored = readProgress(campaign, legacyLevelIds).progress.run
  assert.deepEqual(restored, run)
  assert.deepEqual(undoRun(restored!).positions, crateLevel.initial)
})

test('rejects a crate on a wall or a parcel, polarity out of range and new fields on boards without them', () => {
  const valid = { A: 1, B: -1, C: -1, crate: 2, polarity: 3 }
  assert.deepEqual(loadCrateRun(valid, [crateLevel.initial])?.positions, valid)
  assert.equal(loadCrateRun({ ...valid, crate: 4 }), undefined)
  assert.equal(loadCrateRun({ ...valid, crate: 1 }), undefined)
  assert.equal(loadCrateRun({ ...valid, crate: undefined }), undefined)
  assert.equal(loadCrateRun({ ...valid, polarity: 4 }), undefined)
  assert.equal(loadCrateRun({ ...valid, polarity: -1 }), undefined)
  assert.equal(loadCrateRun({ ...valid, polarity: 0.5 }), undefined)
  assert.equal(loadCrateRun({ A: 1, B: -1, C: -1, crate: 2 }), undefined)
  assert.equal(loadCrateRun(valid, [{ ...valid, crate: 4 }]), undefined)

  assert.equal(load(1, { positions: { ...level.initial, crate: 0 } }).run, undefined)
  assert.equal(load(1, { positions: { ...level.initial, polarity: 0 } }).run, undefined)
  assert.ok(load(1).run)
})
