import assert from 'node:assert/strict'
import { test } from 'node:test'
import { levels } from '../levels/index.ts'
import { parseBoard } from '../levels/boards.ts'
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

function load(used: number, flags: object = {}, version = 5) {
  const positions = level.initial
  const run = { level: 1, positions, history: Array.from({ length: used }, () => positions), won: false, ...flags }
  saved.clear()
  saved.set(version === 4 ? 'parcel-pull.profile' : 'parcel-pull.save', JSON.stringify({ version, sound: true, hints: 0, results, run }))
  return readProgress(levels).progress
}

test('keeps a run of any length and strips the fields of the old limit and bonus', () => {
  const long = load(40, { bonus: true, bonusRequested: true }).run
  assert.equal(long?.history.length, 40)
  assert.deepEqual(Object.keys(long!).sort(), ['history', 'level', 'positions', 'won'])
})

test('drops the run of a version 4 profile once but keeps the completed results', () => {
  const progress = load(2, {}, 4)
  assert.equal(progress.run, undefined)
  assert.deepEqual(progress.results, results)
  assert.equal(load(2).run?.history.length, 2)
})

// Level 101 has no distance table, so these reads also show that validation needs only the board and its minimum.
const crateLevel = { ...parseBoard(101, ['.AX.', '#...'], ['W1T', 'S2A', 'E2T']), minimum: 3 }
const campaign = [...levels, crateLevel]
const unlocked = Object.fromEntries(levels.map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))

function loadCrateRun(positions: object, history: object[] = []) {
  const run = { level: 101, positions, history, won: false }
  saved.clear()
  saved.set('parcel-pull.save', JSON.stringify({ version: 5, sound: true, hints: 0, results: unlocked, run }))
  return readProgress(campaign).progress.run
}

test('saves and restores a run with a crate and toggle polarity', async () => {
  saved.clear()
  saved.set('parcel-pull.campaign', JSON.stringify({ version: 3, sound: true, hints: 0, results: unlocked }))
  const toggle = crateLevel.magnets.find(({ id }) => id === 'W1T')!
  const run = moveRun(crateLevel, freshRun(crateLevel), toggle)
  assert.deepEqual(run.positions, { A: 0, B: -1, C: -1, crate: 1, polarity: 2 })
  await writeProgress(campaign, readProgress(campaign).progress, { run })

  const restored = readProgress(campaign).progress.run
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
const profileKey = 'parcel-pull.save'
const v4Key = 'parcel-pull.profile'
const legacyKey = 'parcel-pull.progress'

test('converts a legacy v2 record once, keeps the legacy key untouched and ignores it afterwards', async () => {
  saved.clear()
  const legacy = JSON.stringify({ version: 2, sound: false, hints: 2, results })
  saved.set(legacyKey, legacy)
  const loaded = readProgress(levels)
  assert.equal(loaded.converted, true)
  assert.deepEqual(loaded.progress.results, results)
  assert.equal(loaded.progress.hints, 2)
  assert.equal(loaded.progress.sound, false)

  await writeProgress(levels, loaded.progress, {})
  assert.equal(JSON.parse(saved.get(profileKey)!).version, 5)
  assert.equal(saved.get(campaignKey), undefined)
  assert.equal(saved.get(legacyKey), legacy)

  saved.set(legacyKey, JSON.stringify({ version: 2, sound: true, hints: 0, results: { 1: { moves: 2, stars: 3 }, 2: { moves: 4, stars: 3 } } }))
  const again = readProgress(levels)
  assert.equal(again.converted, false)
  assert.deepEqual(again.progress.results, results)
})

test('keeps the level numbers and credits hints when converting a legacy v1 record', () => {
  saved.clear()
  const winLevel = 13
  saved.set(legacyKey, JSON.stringify({
    version: 1, sound: true,
    results: { 1: { moves: 2, stars: 3 }, 13: { moves: levels[winLevel - 1].minimum, stars: 3 } },
  }))
  const loaded = readProgress(levels)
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
    const loaded = readProgress(levels)
    assert.equal(loaded.converted, false)
    assert.deepEqual(loaded.progress.results, {})
  }
})

test('does not import older keys again when the profile key is corrupted or has another version', () => {
  for (const invalid of ['{broken', JSON.stringify({ version: 4, sound: true, hints: 0, results }), JSON.stringify({ version: 6, sound: true, hints: 0, results })]) {
    saved.clear()
    saved.set(campaignKey, JSON.stringify({ version: 3, sound: true, hints: 0, results }))
    saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 0, results }))
    saved.set(profileKey, invalid)
    const loaded = readProgress(levels)
    assert.equal(loaded.converted, false)
    assert.deepEqual(loaded.progress.results, {})
  }
})

test('starts empty without either key and keeps preferences in their shared keys', () => {
  saved.clear()
  saved.set(`${legacyKey}.language`, 'cs')
  const loaded = readProgress(levels)
  assert.equal(loaded.converted, false)
  assert.deepEqual(loaded.progress, {
    version: 5, campaign: 0, sound: true, music: true, vibration: true, language: 'cs', hints: 0, results: {}, streak: 0, coins: 0, chestsOpened: 0,
    paidStars: {}, owned: [], equipped: { parcel: 'parcel-1', board: 'board-1' }, claimsIssued: 0,
  })
})

test('reads the music choice from its shared key, apart from the sound', () => {
  saved.clear()
  saved.set(`${legacyKey}.music`, 'false')
  const loaded = readProgress(levels).progress
  assert.equal(loaded.music, false)
  assert.equal(loaded.sound, true)
  assert.equal(writePreference('music', true), true)
  assert.equal(readProgress(levels).progress.music, true)
})

test('reads the vibration choice from its shared key and keeps it out of the older keys', async () => {
  saved.clear()
  saved.set(`${legacyKey}.vibration`, 'false')
  assert.equal(readProgress(levels).progress.vibration, false)
  assert.equal(writePreference('vibration', true), true)
  assert.equal(saved.get(`${legacyKey}.vibration`), 'true')
  assert.equal(readProgress(levels).progress.vibration, true)
  assert.equal(saved.has('parcel-pull.campaign'), false)
})

test('keeps the reduced motion choice in its own key and leaves it unset by default', async () => {
  saved.clear()
  assert.equal(readProgress(levels).progress.reduceMotion, undefined)
  assert.equal(writePreference('reduceMotion', false), true)
  assert.equal(saved.get(`${legacyKey}.reduceMotion`), 'false')
  assert.equal(readProgress(levels).progress.reduceMotion, false)
})

test('never writes the older keys', async () => {
  saved.clear()
  saved.set(v4Key, 'profile')
  saved.set(legacyKey, 'legacy')
  saved.set(campaignKey, 'campaign')
  await writeProgress(levels, readProgress(levels).progress, { run: freshRun(level) })
  assert.equal(saved.get(legacyKey), 'legacy')
  assert.equal(saved.get(campaignKey), 'campaign')
  assert.equal(saved.get(v4Key), 'profile')
})

const completedLevels = (count: number) =>
  Object.fromEntries(levels.slice(0, count).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))

test('migrates a version 3 profile to version 5 with coins for passed chests and an empty streak', async () => {
  saved.clear()
  const run = { level: 24, positions: levels[23].initial, history: [], won: false }
  saved.set(campaignKey, JSON.stringify({ version: 3, sound: false, hints: 2, results: completedLevels(23), run }))
  const loaded = readProgress(levels)
  assert.equal(loaded.converted, true)
  assert.equal(loaded.progress.coins, 2 * chestCoins)
  assert.equal(loaded.progress.streak, 0)
  assert.equal(loaded.progress.hints, 2)
  assert.equal(loaded.progress.sound, false)
  assert.equal(Object.keys(loaded.progress.results).length, 23)
  assert.equal(loaded.progress.run, undefined)

  await writeProgress(levels, loaded.progress, {})
  const stored = JSON.parse(saved.get(profileKey)!)
  assert.equal(JSON.parse(saved.get(campaignKey)!).version, 3)
  assert.equal(stored.version, 5)
  assert.equal(stored.coins, 2 * chestCoins)
  const again = readProgress(levels)
  assert.equal(again.converted, false)
  assert.equal(again.progress.coins, 2 * chestCoins)
})

test('keeps a saved streak and coins and repairs malformed values in a version 4 profile', () => {
  saved.clear()
  saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 0, results: completedLevels(12), streak: 5, coins: 350 }))
  assert.deepEqual(readProgress(levels).progress, {
    version: 5, campaign: 0, sound: true, music: true, vibration: true, hints: 0, results: completedLevels(12), streak: 5, coins: 350,
    chestsOpened: 1, paidStars: Object.fromEntries(Object.entries(completedLevels(12)).map(([id, { stars }]) => [id, stars])),
    owned: [], equipped: { parcel: 'parcel-1', board: 'board-1' }, claimsIssued: 0,
  })
  saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 0, results: completedLevels(12), streak: -1, coins: 'many' }))
  const repaired = readProgress(levels).progress
  assert.equal(repaired.streak, 0)
  assert.equal(repaired.coins, chestCoins)
})

test('grows the streak with every win, also on replays, and breaks it on request', () => {
  saved.clear()
  let progress = readProgress(levels).progress
  progress = applyProgressChange(progress, { result: { level: 1, moves: 2, stars: 3 } }).progress
  progress = applyProgressChange(progress, { result: { level: 1, moves: 3, stars: 2 } }).progress
  assert.equal(progress.streak, 2)
  progress = applyProgressChange(progress, { run: freshRun(level), breakStreak: true }).progress
  assert.equal(progress.streak, 0)
  assert.equal(progress.results[1].stars, 3)
})

test('opens a chest with coins on every tenth first completion only', () => {
  saved.clear()
  saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 0, results: completedLevels(9), streak: 0, coins: 0 }))
  let progress = readProgress(levels).progress
  const tenth = applyProgressChange(progress, { result: { level: 10, moves: levels[9].minimum, stars: 3 } })
  assert.equal(tenth.chest, true)
  assert.equal(tenth.progress.coins, chestCoins + 15)
  progress = tenth.progress
  const replay = applyProgressChange(progress, { result: { level: 10, moves: levels[9].minimum, stars: 3 } })
  assert.equal(replay.chest, false)
  assert.equal(replay.progress.coins, chestCoins + 15)
  const eleventh = applyProgressChange(progress, { result: { level: 11, moves: levels[10].minimum, stars: 3 } })
  assert.equal(eleventh.chest, false)
})

test('a new game clears levels, stars, the streak and the run but keeps coins, hints and settings', async () => {
  saved.clear()
  saved.set(v4Key, JSON.stringify({
    version: 4, sound: true, hints: 2, results: completedLevels(12), streak: 5, coins: 100, run: freshRun(levels[12]),
  }))
  writePreference('music', false)
  writePreference('language', 'cs')
  const before = readProgress(levels).progress
  await writeProgress(levels, before, { reset: true })
  const after = readProgress(levels).progress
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
  let progress = readProgress(levels).progress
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
  saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 0, results: {}, streak: 0, coins: 45, daily }))
  assert.deepEqual(readProgress(levels).progress.daily, daily)
  for (const broken of [{ date: '2026-02-30', day: 1 }, { date: '2026-12-07', day: 8 }, { date: 'today', day: 1 }]) {
    saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 0, results: {}, streak: 0, coins: 45, daily: broken }))
    assert.equal(readProgress(levels).progress.daily, undefined)
  }
})

test('marks only a profile without any saved key as fresh and keeps its first visit through a reload and a new game', async () => {
  saved.clear()
  assert.equal(readProgress(levels).fresh, true)
  const first = readProgress(levels).progress
  await writeProgress(levels, first, { firstVisit: '2026-12-07' })
  const reloaded = readProgress(levels)
  assert.equal(reloaded.fresh, false)
  assert.equal(reloaded.progress.firstVisit, '2026-12-07')
  assert.equal(applyProgressChange(reloaded.progress, { reset: true }).progress.firstVisit, '2026-12-07')
  saved.set(profileKey, JSON.stringify({ version: 5, sound: true, hints: 0, results: {}, streak: 0, coins: 0, firstVisit: 'today' }))
  assert.equal(readProgress(levels).progress.firstVisit, undefined)
  saved.clear()
  saved.set(campaignKey, JSON.stringify({ version: 3, sound: true, hints: 0, results }))
  assert.equal(readProgress(levels).fresh, false)
})

test('a new game keeps coins, hints and the daily row and never pays a chest twice', () => {
  saved.clear()
  let progress = readProgress(levels).progress
  for (let id = 1; id <= 10; id++) progress = applyProgressChange(progress, { result: { level: id, moves: levels[id - 1].minimum, stars: 3 } }).progress
  progress = applyProgressChange(progress, { claimDaily: { date: '2026-12-07', doubled: false } }).progress
  assert.equal(progress.coins, chestCoins + 10 + 10 * 15)
  assert.equal(progress.chestsOpened, 1)
  const hints = progress.hints
  progress = applyProgressChange(progress, { reset: true }).progress
  assert.deepEqual(progress.results, {})
  assert.equal(progress.coins, chestCoins + 10 + 10 * 15)
  assert.equal(progress.hints, hints)
  assert.deepEqual(progress.daily, { date: '2026-12-07', day: 1 })
  let chest = false
  for (let id = 1; id <= 10; id++) {
    const change = applyProgressChange(progress, { result: { level: id, moves: levels[id - 1].minimum, stars: 3 } })
    progress = change.progress
    chest ||= change.chest
  }
  assert.equal(chest, false)
  assert.equal(progress.coins, chestCoins + 10 + 10 * 15)
  const next = applyProgressChange(progress, { reset: false })
  assert.equal(next.progress.chestsOpened, 1)
})

test('counts chests a version 4 profile already passed as opened', () => {
  saved.clear()
  saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 0, results: completedLevels(25), streak: 0, coins: 0, chestsOpened: 1 }))
  assert.equal(readProgress(levels).progress.chestsOpened, 2)
})

test('sells a hint for coins only when the player has enough', () => {
  saved.clear()
  const progress = { ...readProgress(levels).progress, coins: hintPrice + 5 }
  const bought = applyProgressChange(progress, { buyHint: true })
  assert.equal(bought.bought, true)
  assert.equal(bought.progress.coins, 5)
  const refused = applyProgressChange(bought.progress, { buyHint: true })
  assert.equal(refused.bought, false)
  assert.equal(refused.progress.coins, 5)
})

test('a portal store takes over the local save once and then keeps its own', async () => {
  saved.clear()
  saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 2, results: {}, streak: 0, coins: 70 }))
  saved.set(`${legacyKey}.music`, 'false')
  const portal = new Map<string, string>()
  const store = {
    getItem: (key: string) => portal.get(key) ?? null,
    setItem: (key: string, value: string) => { portal.set(key, value) },
    removeItem: (key: string) => { portal.delete(key) },
  }
  useSaveStore(store)
  try {
    let progress = readProgress(levels).progress
    assert.equal(progress.coins, 70)
    assert.equal(progress.music, false)
    await writeProgress(levels, progress, { claimDaily: { date: '2026-12-07', doubled: false } })
    assert.equal(JSON.parse(saved.get(v4Key) ?? '{}').coins, 70)
    saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 0, results: {}, streak: 0, coins: 999 }))
    useSaveStore(store)
    progress = readProgress(levels).progress
    assert.equal(progress.coins, 80)
  } finally {
    useSaveStore(localStorage)
  }
})

test('keeps localStorage when the portal store fails while taking over the local save', () => {
  saved.clear()
  saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 0, results: {}, streak: 0, coins: 70 }))
  const failing = {
    getItem: () => null,
    setItem: () => { throw new Error('quota') },
    removeItem: () => undefined,
  }
  assert.equal(useSaveStore(failing), false)
  assert.equal(readProgress(levels).progress.coins, 70)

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
  // The newest save must be the one that arrives, not the version 4 it was imported from.
  saved.set(profileKey, JSON.stringify({ version: 5, sound: true, hints: 0, results: {}, streak: 0, coins: 90 }))
  saved.set(`${legacyKey}.music`, 'false')
  assert.equal(useSaveStore(cutShort), false)
  try {
    assert.equal(useSaveStore(cutShort), true)
    assert.equal(readProgress(levels).progress.coins, 90)
  } finally {
    useSaveStore(localStorage)
  }
})

const stored = () => JSON.parse(saved.get(profileKey)!)
const win = (id: number, stars: number) => ({ level: id, moves: levels[id - 1].minimum, stars })
const wonRun = (id: number) => ({ level: id, positions: { A: -1, B: -1, C: -1 }, history: [levels[id - 1].initial], won: true })

test('migrates every older version keeping progress, coins, chests, daily row, hints, streak and settings, and drops only the run', () => {
  const kept = { sound: false, hints: 2, results: completedLevels(12) }
  const run = { level: 13, positions: levels[12].initial, history: [], won: false }
  const cases: [string, string, number[]][] = [
    [legacyKey, JSON.stringify({ version: 1, ...kept, run }), [1]],
    [legacyKey, JSON.stringify({ version: 2, ...kept, run }), [2]],
    [campaignKey, JSON.stringify({ version: 3, ...kept, run }), [3]],
    [v4Key, JSON.stringify({
      version: 4, ...kept, run, streak: 4, coins: 130, chestsOpened: 1, daily: { date: '2026-12-07', day: 2 }, firstVisit: '2026-12-01',
    }), [4]],
  ]
  for (const [key, record, [version]] of cases) {
    saved.clear()
    saved.set(key, record)
    writePreference('language', 'cs')
    const { progress, converted } = readProgress(levels)
    assert.equal(converted, true, `version ${version}`)
    assert.equal(progress.version, 5)
    assert.equal(progress.run, undefined, `version ${version}`)
    assert.equal(progress.hints, version === 1 ? 3 : 2)
    assert.equal(progress.sound, false)
    assert.equal(progress.language, 'cs')
    assert.equal(Object.keys(progress.results).length, 12, `version ${version}`)
    assert.equal(progress.chestsOpened, 1)
    assert.equal(progress.coins, version === 4 ? 130 : chestCoins)
    if (version === 4) {
      assert.equal(progress.streak, 4)
      assert.deepEqual(progress.daily, { date: '2026-12-07', day: 2 })
      assert.equal(progress.firstVisit, '2026-12-01')
    }
    for (const { stars } of Object.values(progress.results)) assert.equal(stars, 3)
    assert.deepEqual(progress.paidStars, Object.fromEntries(Object.keys(progress.results).map((id) => [id, 3])), `version ${version}`)
  }
})

test('keeps a result with fewer moves than the new minimum and raises its moves to the minimum', () => {
  saved.clear()
  saved.set(v4Key, JSON.stringify({ version: 4, sound: true, hints: 0, results: { 1: { moves: 1, stars: 3 }, 2: { moves: levels[1].minimum, stars: 2 } } }))
  const { results } = readProgress(levels).progress
  assert.deepEqual(results[1], { moves: levels[0].minimum, stars: 3 })
  assert.deepEqual(results[2], { moves: levels[1].minimum, stars: 2 })
})

test('pays 5 coins per newly earned star in the same write as the result and never again for the same stars', () => {
  saved.clear()
  let progress = readProgress(levels).progress
  let change = applyProgressChange(progress, { run: wonRun(1), result: win(1, 2) })
  assert.equal(change.starCoins, 10)
  assert.equal(change.progress.coins, 10)
  progress = change.progress
  change = applyProgressChange(progress, { run: wonRun(1), result: win(1, 3) })
  assert.equal(change.starCoins, 5)
  assert.equal(change.progress.coins, 15)
  progress = change.progress
  change = applyProgressChange(progress, { run: wonRun(1), result: win(1, 1) })
  assert.equal(change.starCoins, 0)
  assert.equal(change.progress.coins, 15)
  assert.equal(change.progress.doubling, undefined)
})

function persist(change: object = {}) {
  saved.clear()
  saved.set(profileKey, JSON.stringify({ ...readProgress(levels).progress, ...change }))
}

test('a new game keeps the paid stars so the same stars pay nothing the second time, and keeps coins and looks', async () => {
  persist({ coins: 600 })
  const start = readProgress(levels).progress
  await writeProgress(levels, start, { result: win(1, 3), buyItem: 'parcel-2' })
  await writeProgress(levels, start, { equipItem: 'parcel-2' })
  await writeProgress(levels, start, { reset: true })
  const after = readProgress(levels).progress
  assert.deepEqual(after.results, {})
  assert.deepEqual(after.paidStars, { 1: 3 })
  assert.equal(after.coins, 600 + 15 - 50)
  assert.deepEqual(after.owned, ['parcel-2'])
  assert.equal(after.equipped.parcel, 'parcel-2')
  const replay = applyProgressChange(after, { result: win(1, 3) })
  assert.equal(replay.starCoins, 0)
  assert.equal(replay.progress.coins, 565)
  assert.equal(applyProgressChange(after, { result: win(2, 3) }).starCoins, 15)
})

test('doubles the star coins of a win once and not the chest, also when it is asked for twice or the page reloads', async () => {
  persist({ results: completedLevels(9), paidStars: completedPaid(9) })
  const start = readProgress(levels).progress
  const won = await writeProgress(levels, start, { run: wonRun(10), result: win(10, 3) })
  assert.equal(won.chest, true)
  assert.deepEqual(readProgress(levels).progress.doubling, { id: 1, level: 10, coins: 15 })
  const coinsBefore = readProgress(levels).progress.coins
  assert.equal(coinsBefore, 15 + chestCoins)

  const [first, second] = await Promise.all([
    writeProgress(levels, start, { doubleCoins: 1 }),
    writeProgress(levels, start, { doubleCoins: 1 }),
  ])
  assert.deepEqual([first.doubled, second.doubled], [15, 0])
  const reloaded = readProgress(levels).progress
  assert.equal(reloaded.coins, coinsBefore + 15)
  assert.equal(reloaded.doubling, undefined)
  assert.equal((await writeProgress(levels, start, { doubleCoins: 1 })).doubled, 0)
})

function completedPaid(count: number) {
  return Object.fromEntries(Object.keys(completedLevels(count)).map((id) => [id, 3]))
}

test('keeps the doubling claim through a reload of the won run and drops it when the next level or a replay starts', async () => {
  persist()
  const start = readProgress(levels).progress
  await writeProgress(levels, start, { run: wonRun(1), result: win(1, 3) })
  assert.deepEqual(readProgress(levels).progress.doubling, { id: 1, level: 1, coins: 15 })

  await writeProgress(levels, start, { run: freshRun(levels[1]) })
  assert.equal(readProgress(levels).progress.doubling, undefined)
  assert.equal((await writeProgress(levels, start, { doubleCoins: 1 })).doubled, 0)

  await writeProgress(levels, start, { run: wonRun(2), result: win(2, 3) })
  await writeProgress(levels, start, { run: freshRun(levels[1]) })
  assert.equal(readProgress(levels).progress.doubling, undefined)

  // A claim that does not fit the saved run is ignored on reading.
  await writeProgress(levels, start, { run: wonRun(3), result: win(3, 3) })
  saved.set(profileKey, JSON.stringify({ ...stored(), doubling: { ...stored().doubling, level: 2 } }))
  assert.equal(readProgress(levels).progress.doubling, undefined)
})

test('a win without new stars offers no doubling', () => {
  const progress = applyProgressChange(readProgress(levels).progress, { result: win(1, 3) }).progress
  const replay = applyProgressChange(progress, { run: wonRun(1), result: win(1, 3) })
  assert.equal(replay.progress.doubling, undefined)
  assert.equal(applyProgressChange(replay.progress, { doubleCoins: 1 }).doubled, 0)
})

test('buys an item at most once and never takes the balance below zero, also when it is asked for repeatedly', async () => {
  persist({ coins: 120 })
  const start = readProgress(levels).progress
  const bought = await Promise.all(['parcel-2', 'parcel-2', 'board-2', 'parcel-5', 'unknown-1']
    .map((id) => writeProgress(levels, start, { buyItem: id })))
  assert.deepEqual(bought.map(({ purchased }) => purchased), [true, false, false, false, false])
  const after = readProgress(levels).progress
  assert.equal(after.coins, 70)
  assert.deepEqual(after.owned, ['parcel-2'])
  assert.equal(applyProgressChange(after, { equipItem: 'parcel-5' }).progress.equipped.parcel, 'parcel-1')
  assert.equal(applyProgressChange(after, { equipItem: 'parcel-2' }).progress.equipped.parcel, 'parcel-2')
  assert.equal(applyProgressChange(after, { buyItem: 'parcel-1' }).purchased, false)
})

test('drops unknown items on reading and returns an unowned equipped item to the default', () => {
  saved.clear()
  saved.set(profileKey, JSON.stringify({
    version: 5, sound: true, hints: 0, results: {}, streak: 0, coins: 0,
    owned: ['parcel-2', 'parcel-2', 'gone-7', 'parcel-1', 5], equipped: { parcel: 'parcel-3', board: 'board-1' },
  }))
  const { owned, equipped } = readProgress(levels).progress
  assert.deepEqual(owned, ['parcel-2'])
  assert.deepEqual(equipped, { parcel: 'parcel-1', board: 'board-1' })
  saved.set(profileKey, JSON.stringify({
    version: 5, sound: true, hints: 0, results: {}, streak: 0, coins: 0, owned: ['parcel-2'], equipped: { parcel: 'parcel-2', board: 'parcel-2' },
  }))
  assert.deepEqual(readProgress(levels).progress.equipped, { parcel: 'parcel-2', board: 'board-1' })
})

test('a corrupted profile starts empty, a store that fails later keeps the game running unsaved and queued writes all land', async () => {
  saved.clear()
  saved.set(profileKey, '{broken')
  assert.equal(readProgress(levels).progress.coins, 0)

  const fresh = readProgress(levels).progress
  let failing = false
  const flaky = {
    getItem: () => { if (failing) throw new DOMException('blocked', 'SecurityError'); return null },
    setItem: () => undefined,
    removeItem: () => undefined,
  }
  assert.equal(useSaveStore(flaky), true)
  try {
    failing = true
    assert.equal(readProgress(levels).available, false)
    const unsaved = await writeProgress(levels, fresh, { result: win(1, 3) })
    assert.equal(unsaved.available, false)
    assert.equal(unsaved.progress.coins, 15)
  } finally {
    useSaveStore(localStorage)
  }

  saved.clear()
  await Promise.all([1, 2, 3].map((id) => writeProgress(levels, fresh, { result: win(id, 3) })))
  const after = readProgress(levels).progress
  assert.deepEqual(Object.keys(after.results).sort(), ['1', '2', '3'])
  assert.equal(after.coins, 45)
})

test('a video that ends after another win neither pays nor uses up the newer claim, also on the same level', async () => {
  for (const next of [win(2, 3), win(1, 3)]) {
    persist()
    const start = readProgress(levels).progress
    await writeProgress(levels, start, { run: wonRun(1), result: win(1, 2) })
    const claim = readProgress(levels).progress.doubling!
    await writeProgress(levels, start, { run: freshRun(levels[next.level - 1]) })
    await writeProgress(levels, start, { run: wonRun(next.level), result: next })
    const before = readProgress(levels).progress
    assert.ok(before.doubling && before.doubling.id > claim.id)

    const late = await writeProgress(levels, start, { doubleCoins: claim.id })
    assert.equal(late.doubled, 0)
    const after = readProgress(levels).progress
    assert.equal(after.coins, before.coins)
    assert.deepEqual(after.doubling, before.doubling)
    assert.equal((await writeProgress(levels, start, { doubleCoins: after.doubling!.id })).doubled, before.doubling.coins)
  }
})

test('a new game never hands out the id of an earlier claim again', async () => {
  persist()
  const start = readProgress(levels).progress
  await writeProgress(levels, start, { run: wonRun(1), result: win(1, 2) })
  await writeProgress(levels, start, { reset: true })
  await writeProgress(levels, start, { run: wonRun(1), result: win(1, 3) })
  assert.equal(readProgress(levels).progress.doubling?.id, 2)
  assert.equal((await writeProgress(levels, start, { doubleCoins: 1 })).doubled, 0)
})

test('restores a run in play or won on a completed level beyond the unbroken row and drops one on a locked level', () => {
  const completed = { 1: win(1, 3), 20: win(20, 3) }
  const playing = { level: 20, positions: levels[19].initial, history: [levels[19].initial], won: false }
  for (const run of [playing, wonRun(20)]) {
    persist({ results: completed, run })
    assert.deepEqual(readProgress(levels).progress.run, run)
  }
  persist({ results: { 1: win(1, 3) }, run: playing })
  assert.equal(readProgress(levels).progress.run, undefined)
})

test('drops a result whose number of moves is not a positive integer instead of raising it to a win', () => {
  for (const moves of [-1, 0, 1.5, '2', null]) {
    persist({ results: { 1: { moves, stars: 3 } } })
    const { results, paidStars } = readProgress(levels).progress
    assert.deepEqual(results, {}, String(moves))
    assert.deepEqual(paidStars, {}, String(moves))
  }
})

test('a board opened before a new game changes nothing in the new campaign and neither pays nor loses a coin', async () => {
  persist({ coins: 100, hints: 1, results: completedLevels(12), streak: 4 })
  const old = readProgress(levels).progress
  await writeProgress(levels, old, { reset: true })
  const playing = { level: 1, positions: levels[0].initial, history: [], won: false }
  await writeProgress(levels, old, { campaign: 1, run: playing })
  const fresh = readProgress(levels).progress
  assert.equal(fresh.campaign, 1)

  for (const change of [
    { run: wonRun(40), result: win(40, 3) }, { run: wonRun(1), result: win(1, 3) }, { run: freshRun(levels[39]) },
    { run: freshRun(levels[0]), breakStreak: true }, { spendHint: true }, { buyHint: true },
  ]) {
    const written = await writeProgress(levels, old, { campaign: old.campaign, ...change })
    assert.equal(written.outdated, true)
    assert.equal(written.starCoins, 0)
    assert.equal(written.spent || written.bought || written.firstCompletion || written.chest, false)
    assert.deepEqual(readProgress(levels).progress, fresh)
  }

  // The rejected win did not use up its stars: the new campaign pays those that were never paid, once.
  const won = await writeProgress(levels, fresh, { campaign: 1, run: wonRun(13), result: win(13, 3) })
  assert.equal(won.outdated, false)
  assert.equal(won.starCoins, 15)
  assert.equal((await writeProgress(levels, fresh, { campaign: 1, run: wonRun(1), result: win(1, 3) })).starCoins, 0)
})

test('an old board leaves the doubling claim of the new campaign and still lets the player buy looks', async () => {
  persist({ coins: 100 })
  const old = readProgress(levels).progress
  await writeProgress(levels, old, { reset: true })
  await writeProgress(levels, old, { campaign: 1, run: wonRun(1), result: win(1, 3) })
  await writeProgress(levels, old, { campaign: 0, run: freshRun(levels[4]) })
  assert.equal(readProgress(levels).progress.doubling?.coins, 15)
  assert.equal((await writeProgress(levels, old, { campaign: 0, buyItem: 'parcel-2' })).purchased, true)
})

test('reads a version 5 save without a campaign as the first one and repairs a malformed one', () => {
  for (const campaign of [undefined, -1, 'one']) {
    persist({ campaign, results: completedLevels(2) })
    const { progress } = readProgress(levels)
    assert.equal(progress.campaign, 0)
    assert.deepEqual(progress.results, completedLevels(2))
  }
})
