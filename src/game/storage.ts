import { isWon, moveLimit, parcels } from './logic/game.ts'
import type { Level, State } from './logic/game.ts'
import { bonusMoves } from './run.ts'
import type { SavedRun } from './run.ts'
import type { Language } from '../i18n/index.ts'
import type { SaveStore } from '../platform/contract.ts'
import { dailyOffer, dailyRewards, isLocalDate } from './daily.ts'
import type { DailyClaim } from './daily.ts'

type Result = { moves: number; stars: number }
export type ProgressChange = {
  run?: SavedRun
  result?: { level: number; moves: number; stars: number }
  spendHint?: boolean
  breakStreak?: boolean
  // A new game clears levels, stars, the streak and the run; coins, hints, the daily row, opened chests and settings stay.
  reset?: boolean
  claimDaily?: { date: string; doubled: boolean }
  buyHint?: boolean
  firstVisit?: string
}
export type Progress = {
  version: 4
  sound: boolean
  music: boolean
  vibration: boolean
  language?: Language
  hints: number
  results: Record<number, Result>
  run?: SavedRun
  streak: number
  coins: number
  // Chests already paid, counted in tens of completed levels, so replaying after a new game never pays one twice.
  chestsOpened: number
  daily?: DailyClaim
  // The local day a clean profile first opened the game; the daily reward waits until a later day.
  firstVisit?: string
}

export const chestInterval = 10
export const chestCoins = 100
export const hintPrice = 20

export const progressKey = 'parcel-pull.profile'
const key = progressKey
// Older builds only know these keys and discard what they cannot read, so this build imports the newest of them once
// and never writes either: the 100-level build keeps version 3 in the campaign key, the 40-level build versions 1 and 2.
const sources = [
  { key: 'parcel-pull.campaign', versions: [3] },
  { key: 'parcel-pull.progress', versions: [1, 2] },
]
const preferenceKey = 'parcel-pull.progress'
const preferenceNames = ['sound', 'music', 'vibration', 'language'] as const
let store = (): SaveStore => localStorage

function readLocal(name: string) {
  try {
    return localStorage.getItem(name)
  } catch {
    // A browser that blocks storage has nothing to bring over.
    return null
  }
}

// Returns false and keeps localStorage when the portal store fails while taking over the local save.
export function useSaveStore(next: SaveStore) {
  const profiles = [...sources.map((source) => source.key), key]
  // The profile goes last, so a store holding it has taken over everything, and a transfer cut short repeats.
  const names = [...preferenceNames.map((name) => `${preferenceKey}.${name}`), ...profiles]
  try {
    // Players from builds before the portal store keep their progress: it moves over once, while the store holds none.
    if (profiles.every((name) => next.getItem(name) === null)) {
      for (const name of names) {
        const value = readLocal(name)
        if (value !== null) next.setItem(name, value)
      }
    }
  } catch {
    return false
  }
  store = () => next
  return true
}
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

function validPositions(value: unknown, level: Level): value is State {
  if (!record(value)) return false
  const occupied = new Set<number>()
  const onBoard = (index: unknown): index is number => typeof index === 'number' && Number.isInteger(index) && index >= 0 &&
    index < level.width * level.height && !level.walls.has(index) && !occupied.has(index)
  const parcelsValid = parcels.every((parcel) => {
    const index = value[parcel]
    if (index === -1) return true
    if (!onBoard(index) || level.initial[parcel] === -1) return false
    occupied.add(index)
    return true
  })
  if (!parcelsValid) return false
  if (level.initial.crate === undefined ? value.crate !== undefined : !onBoard(value.crate)) return false
  const toggles = level.magnets.filter((magnet) => magnet.toggle !== undefined).length
  const polarity = value.polarity
  return level.initial.polarity === undefined
    ? polarity === undefined
    : typeof polarity === 'number' && Number.isInteger(polarity) && polarity >= 0 && polarity < 2 ** toggles
}

export function unlockedLevel(progress: Progress, lastLevel: number) {
  let level = 1
  while (level < lastLevel && progress.results[level]) level++
  return level
}

export function readProgress(levels: readonly Level[], legacyLevelIds: Readonly<Record<number, number>>) {
  const empty: Progress = {
    version: 4, sound: true, music: true, vibration: true, hints: 0, results: {}, streak: 0, coins: 0, chestsOpened: 0,
  }
  let raw: string | null
  let versions = [4]
  let soundPreference: boolean | undefined
  let vibrationPreference: boolean | undefined
  let musicPreference: boolean | undefined
  let languagePreference: Language | undefined
  try {
    const saves = store()
    raw = saves.getItem(key)
    for (const source of sources) {
      if (raw !== null) break
      raw = saves.getItem(source.key)
      versions = source.versions
    }
    const sound = saves.getItem(`${preferenceKey}.sound`)
    const language = saves.getItem(`${preferenceKey}.language`)
    if (sound === 'true' || sound === 'false') soundPreference = sound === 'true'
    const music = saves.getItem(`${preferenceKey}.music`)
    if (music === 'true' || music === 'false') musicPreference = music === 'true'
    const vibration = saves.getItem(`${preferenceKey}.vibration`)
    if (vibration === 'true' || vibration === 'false') vibrationPreference = vibration === 'true'
    if (language === 'en' || language === 'cs') languagePreference = language
  } catch {
    return { progress: empty, available: false, converted: false, fresh: false }
  }
  if (soundPreference !== undefined) empty.sound = soundPreference
  if (vibrationPreference !== undefined) empty.vibration = vibrationPreference
  if (musicPreference !== undefined) empty.music = musicPreference
  if (languagePreference !== undefined) empty.language = languagePreference
  if (raw === null) return { progress: empty, available: true, converted: false, fresh: true }

  let saved: unknown
  try {
    saved = JSON.parse(raw)
  } catch {
    return { progress: empty, available: true, converted: false, fresh: false }
  }

  const converted = !versions.includes(4)
  if (!record(saved) || typeof saved.version !== 'number' || !versions.includes(saved.version) ||
      typeof saved.sound !== 'boolean' || !record(saved.results)) {
    return { progress: empty, available: true, converted: false, fresh: false }
  }

  const remapped = saved.version === 1
  const currentId = (id: number) => {
    if (!remapped || id <= 12) return id
    return legacyLevelIds[id]
  }
  const progress: Progress = { ...empty, sound: soundPreference ?? saved.sound }
  if (languagePreference === undefined && (saved.language === 'en' || saved.language === 'cs')) {
    progress.language = saved.language
  }
  for (const [storedId, result] of Object.entries(saved.results)) {
    const id = Number(storedId)
    const level = String(id) === storedId ? levels[currentId(id) - 1] : undefined
    if (level && record(result) && typeof result.moves === 'number' && Number.isSafeInteger(result.moves) &&
        result.moves >= level.minimum && typeof result.stars === 'number' && Number.isInteger(result.stars) &&
        result.stars >= 1 && result.stars <= 3) {
      progress.results[level.id] = { moves: result.moves, stars: result.stars }
    }
  }

  const count = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined
  // Profiles from before the chest get the coins of every chest they already passed, once, and start a fresh streak.
  progress.coins = (converted ? undefined : count(saved.coins)) ??
    Math.floor(Object.keys(progress.results).length / chestInterval) * chestCoins
  progress.streak = (converted ? undefined : count(saved.streak)) ?? 0
  const chestsPassed = Math.floor(Object.keys(progress.results).length / chestInterval)
  progress.chestsOpened = Math.max(chestsPassed, (converted ? undefined : count(saved.chestsOpened)) ?? 0)
  const daily = saved.daily
  if (!converted && record(daily) && isLocalDate(daily.date) && typeof daily.day === 'number' && Number.isInteger(daily.day) &&
      daily.day >= 1 && daily.day <= dailyRewards.length) {
    progress.daily = { date: daily.date, day: daily.day }
  }
  if (!converted && isLocalDate(saved.firstVisit)) progress.firstVisit = saved.firstVisit

  if (remapped) {
    progress.hints = Math.min(3, Math.floor(Object.keys(progress.results).length / 3))
  } else if (typeof saved.hints === 'number' && Number.isInteger(saved.hints) && saved.hints >= 0 && saved.hints <= 3) {
    progress.hints = saved.hints
  }

  if (record(saved.run)) {
    const run = saved.run
    const level = typeof run.level === 'number' ? levels[currentId(run.level) - 1] : undefined
    if (level && (level.id <= unlockedLevel(progress, levels.length) || Object.values(legacyLevelIds).includes(level.id)) &&
      validPositions(run.positions, level) && run.won === isWon(run.positions) &&
      (run.bonus === undefined || typeof run.bonus === 'boolean') &&
      (run.bonusRequested === undefined || typeof run.bonusRequested === 'boolean') &&
      (run.bonus !== true || run.bonusRequested === true) &&
      Array.isArray(run.history) && run.history.length <= moveLimit(level) + (run.bonus === true ? bonusMoves : 0) &&
      run.history.every((state: unknown) => validPositions(state, level))) {
      progress.run = {
        level: level.id, positions: run.positions, history: run.history, won: run.won,
        bonus: run.bonus === true, bonusRequested: run.bonusRequested === true,
      }
    }
  }
  return { progress, available: true, converted, fresh: false }
}

export function canWriteProgress() {
  try {
    let probe = `${key}.write-test`
    const saves = store()
    while (saves.getItem(probe) !== null) probe += '.'
    saves.setItem(probe, '1')
    saves.removeItem(probe)
    return true
  } catch {
    return false
  }
}

export function writePreference<Name extends 'sound' | 'music' | 'vibration' | 'language'>(name: Name, value: NonNullable<Progress[Name]>) {
  try {
    store().setItem(`${preferenceKey}.${name}`, String(value))
    return true
  } catch {
    return false
  }
}

export function applyProgressChange(
  previous: Progress,
  { result, spendHint, breakStreak, reset, claimDaily, buyHint, ...change }: ProgressChange,
) {
  const progress: Progress = { ...(reset ? { ...previous, results: {}, streak: 0, run: undefined } : previous), ...change }
  if (breakStreak) progress.streak = 0
  const spent = Boolean(spendHint && progress.hints > 0)
  if (spent) progress.hints--
  const bought = Boolean(buyHint && progress.coins >= hintPrice)
  if (bought) progress.coins -= hintPrice
  let dailyCoins = 0
  const offer = claimDaily && dailyOffer(progress.daily, claimDaily.date)
  if (claimDaily && offer?.claimable) {
    dailyCoins = dailyRewards[offer.day - 1] * (claimDaily.doubled ? 2 : 1)
    progress.coins += dailyCoins
    progress.daily = { date: claimDaily.date, day: offer.day }
  }
  const firstCompletion = result !== undefined && !progress.results[result.level]
  if (result) {
    const best = progress.results[result.level]
    progress.results = {
      ...progress.results,
      [result.level]: {
        moves: Math.min(result.moves, best?.moves ?? result.moves),
        stars: Math.max(result.stars, best?.stars ?? result.stars),
      },
    }
    if (firstCompletion && Object.keys(progress.results).length % 3 === 0) progress.hints = Math.min(3, progress.hints + 1)
    progress.streak++
  }
  const completed = Object.keys(progress.results).length
  const chest = firstCompletion && completed % chestInterval === 0 && completed / chestInterval > progress.chestsOpened
  if (chest) {
    progress.coins += chestCoins
    progress.chestsOpened = completed / chestInterval
  }
  return { progress, spent, bought, dailyCoins, firstCompletion, chest }
}

export async function writeProgress(
  levels: readonly Level[],
  legacyLevelIds: Readonly<Record<number, number>>,
  fallback: Progress,
  change: ProgressChange,
) {
  const write = () => {
    const latest = readProgress(levels, legacyLevelIds)
    const updated = applyProgressChange(latest.available ? latest.progress : fallback, change)
    if (!latest.available) return { ...updated, available: false }
    try {
      store().setItem(key, JSON.stringify(updated.progress))
      return { ...updated, available: true }
    } catch {
      return { ...updated, available: false }
    }
  }
  if (!navigator.locks) return write()
  try {
    return await navigator.locks.request(key, write)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'SecurityError') return write()
    throw error
  }
}
