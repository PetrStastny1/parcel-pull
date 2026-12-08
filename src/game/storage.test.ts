import assert from 'node:assert/strict'
import { test } from 'node:test'
import { legacyLevelIds, levels } from '../levels/index.ts'
import { parseBoard } from '../levels/boards.ts'
import { moveLimit } from './logic/game.ts'
import { freshRun, moveRun, undoRun } from './run.ts'
import { applyProgressChange, chestCoins, hintPrice, readProgress, useSaveStore, writePreference, writeProgress } from './storage.ts'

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
  saved.clear()
  saved.set('parcel-pull.campaign', JSON.stringify({ version: 3, sound: true, hints: 0, results, run }))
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
  saved.clear()
  saved.set('parcel-pull.campaign', JSON.stringify({ version: 3, sound: true, hints: 0, results: unlocked, run }))
  return readProgress(campaign, legacyLevelIds).progress.run
}

test('saves and restores a run with a crate and toggle polarity', async () => {
  saved.clear()
  saved.set('parcel-pull.campaign', JSON.stringify({ version: 3, sound: true, hints: 0, results: unlocked }))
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

const campaignKey = 'parcel-pull.campaign'
const profileKey = 'parcel-pull.profile'
const legacyKey = 'parcel-pull.progress'

test('converts a legacy v2 record once, keeps the legacy key untouched and ignores it afterwards', async () => {
  saved.clear()
  const legacy = JSON.stringify({ version: 2, sound: false, hints: 2, results })
  saved.set(legacyKey, legacy)
  const loaded = readProgress(levels, legacyLevelIds)
  assert.equal(loaded.converted, true)
  assert.deepEqual(loaded.progress.results, results)
  assert.equal(loaded.progress.hints, 2)
  assert.equal(loaded.progress.sound, false)

  await writeProgress(levels, legacyLevelIds, loaded.progress, {})
  assert.equal(JSON.parse(saved.get(profileKey)!).version, 4)
  assert.equal(saved.get(campaignKey), undefined)
  assert.equal(saved.get(legacyKey), legacy)

  saved.set(legacyKey, JSON.stringify({ version: 2, sound: true, hints: 0, results: { 1: { moves: 2, stars: 3 }, 2: { moves: 4, stars: 3 } } }))
  const again = readProgress(levels, legacyLevelIds)
  assert.equal(again.converted, false)
  assert.deepEqual(again.progress.results, results)
})

test('remaps and credits hints when converting a legacy v1 record', () => {
  saved.clear()
  const winLevel = legacyLevelIds[13]
  saved.set(legacyKey, JSON.stringify({
    version: 1, sound: true,
    results: { 1: { moves: 2, stars: 3 }, 13: { moves: levels[winLevel - 1].minimum, stars: 3 } },
  }))
  const loaded = readProgress(levels, legacyLevelIds)
  assert.equal(loaded.converted, true)
  assert.deepEqual(Object.keys(loaded.progress.results).map(Number).sort((a, b) => a - b), [1, winLevel])
  assert.equal(loaded.progress.hints, 0)
})

test('does not convert the legacy key when the campaign key is corrupted or has another version', () => {
  const legacy = JSON.stringify({ version: 2, sound: true, hints: 0, results })
  for (const invalid of ['{broken', JSON.stringify({ version: 2, sound: true, hints: 0, results }), JSON.stringify({ version: 5, sound: true, hints: 0, results })]) {
    saved.clear()
    saved.set(legacyKey, legacy)
    saved.set(campaignKey, invalid)
    const loaded = readProgress(levels, legacyLevelIds)
    assert.equal(loaded.converted, false)
    assert.deepEqual(loaded.progress.results, {})
  }
})

test('does not import older keys again when the profile key is corrupted or has another version', () => {
  for (const invalid of ['{broken', JSON.stringify({ version: 3, sound: true, hints: 0, results }), JSON.stringify({ version: 5, sound: true, hints: 0, results })]) {
    saved.clear()
    saved.set(campaignKey, JSON.stringify({ version: 3, sound: true, hints: 0, results }))
    saved.set(profileKey, invalid)
    const loaded = readProgress(levels, legacyLevelIds)
    assert.equal(loaded.converted, false)
    assert.deepEqual(loaded.progress.results, {})
  }
})

test('starts empty without either key and keeps preferences in their shared keys', () => {
  saved.clear()
  saved.set(`${legacyKey}.language`, 'cs')
  const loaded = readProgress(levels, legacyLevelIds)
  assert.equal(loaded.converted, false)
  assert.deepEqual(loaded.progress, {
    version: 4, sound: true, music: true, vibration: true, language: 'cs', hints: 0, results: {}, streak: 0, coins: 0, chestsOpened: 0,
  })
})

test('reads the music choice from its shared key, apart from the sound', () => {
  saved.clear()
  saved.set(`${legacyKey}.music`, 'false')
  const loaded = readProgress(levels, legacyLevelIds).progress
  assert.equal(loaded.music, false)
  assert.equal(loaded.sound, true)
  assert.equal(writePreference('music', true), true)
  assert.equal(readProgress(levels, legacyLevelIds).progress.music, true)
})

test('reads the vibration choice from its shared key and keeps it out of the older keys', async () => {
  saved.clear()
  saved.set(`${legacyKey}.vibration`, 'false')
  assert.equal(readProgress(levels, legacyLevelIds).progress.vibration, false)
  assert.equal(writePreference('vibration', true), true)
  assert.equal(saved.get(`${legacyKey}.vibration`), 'true')
  assert.equal(readProgress(levels, legacyLevelIds).progress.vibration, true)
  assert.equal(saved.has('parcel-pull.campaign'), false)
})

test('never writes the older keys', async () => {
  saved.clear()
  saved.set(legacyKey, 'legacy')
  saved.set(campaignKey, 'campaign')
  await writeProgress(levels, legacyLevelIds, readProgress(levels, legacyLevelIds).progress, { run: freshRun(level) })
  assert.equal(saved.get(legacyKey), 'legacy')
  assert.equal(saved.get(campaignKey), 'campaign')
})

const completedLevels = (count: number) =>
  Object.fromEntries(levels.slice(0, count).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))

test('migrates a version 3 profile to version 4 with coins for passed chests and an empty streak', async () => {
  saved.clear()
  const run = { level: 24, positions: levels[23].initial, history: [], won: false }
  saved.set(campaignKey, JSON.stringify({ version: 3, sound: false, hints: 2, results: completedLevels(23), run }))
  const loaded = readProgress(levels, legacyLevelIds)
  assert.equal(loaded.converted, true)
  assert.equal(loaded.progress.coins, 2 * chestCoins)
  assert.equal(loaded.progress.streak, 0)
  assert.equal(loaded.progress.hints, 2)
  assert.equal(loaded.progress.sound, false)
  assert.equal(Object.keys(loaded.progress.results).length, 23)
  assert.equal(loaded.progress.run?.level, 24)

  await writeProgress(levels, legacyLevelIds, loaded.progress, {})
  const stored = JSON.parse(saved.get(profileKey)!)
  assert.equal(JSON.parse(saved.get(campaignKey)!).version, 3)
  assert.equal(stored.version, 4)
  assert.equal(stored.coins, 2 * chestCoins)
  const again = readProgress(levels, legacyLevelIds)
  assert.equal(again.converted, false)
  assert.equal(again.progress.coins, 2 * chestCoins)
})

test('keeps a saved streak and coins and repairs malformed values in a version 4 profile', () => {
  saved.clear()
  saved.set(profileKey, JSON.stringify({ version: 4, sound: true, hints: 0, results: completedLevels(12), streak: 5, coins: 350 }))
  assert.deepEqual(readProgress(levels, legacyLevelIds).progress, {
    version: 4, sound: true, music: true, vibration: true, hints: 0, results: completedLevels(12), streak: 5, coins: 350,
    chestsOpened: 1,
  })
  saved.set(profileKey, JSON.stringify({ version: 4, sound: true, hints: 0, results: completedLevels(12), streak: -1, coins: 'many' }))
  const repaired = readProgress(levels, legacyLevelIds).progress
  assert.equal(repaired.streak, 0)
  assert.equal(repaired.coins, chestCoins)
})

test('grows the streak with every win, also on replays, and breaks it on request', () => {
  saved.clear()
  let progress = readProgress(levels, legacyLevelIds).progress
  progress = applyProgressChange(progress, { result: { level: 1, moves: 2, stars: 3 } }).progress
  progress = applyProgressChange(progress, { result: { level: 1, moves: 3, stars: 2 } }).progress
  assert.equal(progress.streak, 2)
  progress = applyProgressChange(progress, { run: freshRun(level), breakStreak: true }).progress
  assert.equal(progress.streak, 0)
  assert.equal(progress.results[1].stars, 3)
})

test('opens a chest with coins on every tenth first completion only', () => {
  saved.clear()
  saved.set(profileKey, JSON.stringify({ version: 4, sound: true, hints: 0, results: completedLevels(9), streak: 0, coins: 0 }))
  let progress = readProgress(levels, legacyLevelIds).progress
  const tenth = applyProgressChange(progress, { result: { level: 10, moves: levels[9].minimum, stars: 3 } })
  assert.equal(tenth.chest, true)
  assert.equal(tenth.progress.coins, chestCoins)
  progress = tenth.progress
  const replay = applyProgressChange(progress, { result: { level: 10, moves: levels[9].minimum, stars: 3 } })
  assert.equal(replay.chest, false)
  assert.equal(replay.progress.coins, chestCoins)
  const eleventh = applyProgressChange(progress, { result: { level: 11, moves: levels[10].minimum, stars: 3 } })
  assert.equal(eleventh.chest, false)
})

test('a new game clears levels, stars, the streak and the run but keeps coins, hints and settings', async () => {
  saved.clear()
  saved.set(profileKey, JSON.stringify({
    version: 4, sound: true, hints: 2, results: completedLevels(12), streak: 5, coins: 100, run: freshRun(levels[12]),
  }))
  writePreference('music', false)
  writePreference('language', 'cs')
  const before = readProgress(levels, legacyLevelIds).progress
  await writeProgress(levels, legacyLevelIds, before, { reset: true })
  const after = readProgress(levels, legacyLevelIds).progress
  assert.deepEqual(after.results, {})
  assert.equal(after.streak, 0)
  assert.equal(after.run, undefined)
  assert.equal(after.coins, 100)
  assert.equal(after.hints, 2)
  assert.equal(after.music, false)
  assert.equal(after.language, 'cs')
})

test('pays the daily reward once a day, doubles it on request and moves along the row', () => {
  saved.clear()
  let progress = readProgress(levels, legacyLevelIds).progress
  let claim = applyProgressChange(progress, { claimDaily: { date: '2026-12-07', doubled: false } })
  assert.equal(claim.dailyCoins, 10)
  progress = claim.progress
  assert.deepEqual(progress.daily, { date: '2026-12-07', day: 1 })
  claim = applyProgressChange(progress, { claimDaily: { date: '2026-12-07', doubled: true } })
  assert.equal(claim.dailyCoins, 0)
  assert.equal(claim.progress.coins, 10)
  claim = applyProgressChange(progress, { claimDaily: { date: '2026-12-08', doubled: true } })
  assert.equal(claim.dailyCoins, 30)
  assert.equal(claim.progress.coins, 40)
  assert.deepEqual(claim.progress.daily, { date: '2026-12-08', day: 2 })
})

test('keeps the daily row through a reload and ignores a malformed one', () => {
  saved.clear()
  const daily = { date: '2026-12-07', day: 3 }
  saved.set(profileKey, JSON.stringify({ version: 4, sound: true, hints: 0, results: {}, streak: 0, coins: 45, daily }))
  assert.deepEqual(readProgress(levels, legacyLevelIds).progress.daily, daily)
  for (const broken of [{ date: '2026-02-30', day: 1 }, { date: '2026-12-07', day: 8 }, { date: 'today', day: 1 }]) {
    saved.set(profileKey, JSON.stringify({ version: 4, sound: true, hints: 0, results: {}, streak: 0, coins: 45, daily: broken }))
    assert.equal(readProgress(levels, legacyLevelIds).progress.daily, undefined)
  }
})

test('marks only a profile without any saved key as fresh and keeps its first visit through a reload and a new game', async () => {
  saved.clear()
  assert.equal(readProgress(levels, legacyLevelIds).fresh, true)
  const first = readProgress(levels, legacyLevelIds).progress
  await writeProgress(levels, legacyLevelIds, first, { firstVisit: '2026-12-07' })
  const reloaded = readProgress(levels, legacyLevelIds)
  assert.equal(reloaded.fresh, false)
  assert.equal(reloaded.progress.firstVisit, '2026-12-07')
  assert.equal(applyProgressChange(reloaded.progress, { reset: true }).progress.firstVisit, '2026-12-07')
  saved.set(profileKey, JSON.stringify({ version: 4, sound: true, hints: 0, results: {}, streak: 0, coins: 0, firstVisit: 'today' }))
  assert.equal(readProgress(levels, legacyLevelIds).progress.firstVisit, undefined)
  saved.clear()
  saved.set(campaignKey, JSON.stringify({ version: 3, sound: true, hints: 0, results }))
  assert.equal(readProgress(levels, legacyLevelIds).fresh, false)
})

test('a new game keeps coins, hints and the daily row and never pays a chest twice', () => {
  saved.clear()
  let progress = readProgress(levels, legacyLevelIds).progress
  for (let id = 1; id <= 10; id++) progress = applyProgressChange(progress, { result: { level: id, moves: levels[id - 1].minimum, stars: 3 } }).progress
  progress = applyProgressChange(progress, { claimDaily: { date: '2026-12-07', doubled: false } }).progress
  assert.equal(progress.coins, chestCoins + 10)
  assert.equal(progress.chestsOpened, 1)
  const hints = progress.hints
  progress = applyProgressChange(progress, { reset: true }).progress
  assert.deepEqual(progress.results, {})
  assert.equal(progress.coins, chestCoins + 10)
  assert.equal(progress.hints, hints)
  assert.deepEqual(progress.daily, { date: '2026-12-07', day: 1 })
  let chest = false
  for (let id = 1; id <= 10; id++) {
    const change = applyProgressChange(progress, { result: { level: id, moves: levels[id - 1].minimum, stars: 3 } })
    progress = change.progress
    chest ||= change.chest
  }
  assert.equal(chest, false)
  assert.equal(progress.coins, chestCoins + 10)
  const next = applyProgressChange(progress, { reset: false })
  assert.equal(next.progress.chestsOpened, 1)
})

test('counts chests a version 4 profile already passed as opened', () => {
  saved.clear()
  saved.set(profileKey, JSON.stringify({ version: 4, sound: true, hints: 0, results: completedLevels(25), streak: 0, coins: 0, chestsOpened: 1 }))
  assert.equal(readProgress(levels, legacyLevelIds).progress.chestsOpened, 2)
})

test('sells a hint for coins only when the player has enough', () => {
  saved.clear()
  const progress = { ...readProgress(levels, legacyLevelIds).progress, coins: hintPrice + 5 }
  const bought = applyProgressChange(progress, { buyHint: true })
  assert.equal(bought.bought, true)
  assert.equal(bought.progress.coins, 5)
  const refused = applyProgressChange(bought.progress, { buyHint: true })
  assert.equal(refused.bought, false)
  assert.equal(refused.progress.coins, 5)
})

test('a portal store takes over the local save once and then keeps its own', async () => {
  saved.clear()
  saved.set(profileKey, JSON.stringify({ version: 4, sound: true, hints: 2, results: {}, streak: 0, coins: 70 }))
  saved.set(`${legacyKey}.music`, 'false')
  const portal = new Map<string, string>()
  const store = {
    getItem: (key: string) => portal.get(key) ?? null,
    setItem: (key: string, value: string) => { portal.set(key, value) },
    removeItem: (key: string) => { portal.delete(key) },
  }
  useSaveStore(store)
  try {
    let progress = readProgress(levels, legacyLevelIds).progress
    assert.equal(progress.coins, 70)
    assert.equal(progress.music, false)
    await writeProgress(levels, legacyLevelIds, progress, { claimDaily: { date: '2026-12-07', doubled: false } })
    assert.equal(JSON.parse(saved.get(profileKey) ?? '{}').coins, 70)
    saved.set(profileKey, JSON.stringify({ version: 4, sound: true, hints: 0, results: {}, streak: 0, coins: 999 }))
    useSaveStore(store)
    progress = readProgress(levels, legacyLevelIds).progress
    assert.equal(progress.coins, 80)
  } finally {
    useSaveStore(localStorage)
  }
})

test('keeps localStorage when the portal store fails while taking over the local save', () => {
  saved.clear()
  saved.set(profileKey, JSON.stringify({ version: 4, sound: true, hints: 0, results: {}, streak: 0, coins: 70 }))
  const failing = {
    getItem: () => null,
    setItem: () => { throw new Error('quota') },
    removeItem: () => undefined,
  }
  assert.equal(useSaveStore(failing), false)
  assert.equal(readProgress(levels, legacyLevelIds).progress.coins, 70)

  const portal = new Map<string, string>()
  const cutShort = {
    getItem: (key: string) => portal.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (key === profileKey && !portal.has('retry')) {
        portal.set('retry', '1')
        throw new Error('quota')
      }
      portal.set(key, value)
    },
    removeItem: (key: string) => { portal.delete(key) },
  }
  saved.set(`${legacyKey}.music`, 'false')
  assert.equal(useSaveStore(cutShort), false)
  try {
    assert.equal(useSaveStore(cutShort), true)
    assert.equal(readProgress(levels, legacyLevelIds).progress.coins, 70)
  } finally {
    useSaveStore(localStorage)
  }
})
