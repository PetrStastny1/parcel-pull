import { isWon, parcels } from './logic/game.ts'
import type { Level, State } from './logic/game.ts'
import type { SavedRun } from './run.ts'
import { buyItem, defaultWardrobe, equipItem, sanitizeWardrobe, starCoins } from './rewards.ts'
import type { Slot } from './rewards.ts'
import type { Language } from '../i18n/index.ts'
import type { SaveStore } from '../platform/contract.ts'
import { dailyOffer, dailyRewards, isLocalDate } from './daily.ts'
import type { DailyClaim } from './daily.ts'

type Result = { moves: number; stars: number }
export type ProgressChange = {
  // The campaign the board on screen was opened in. A new game in another tab ends it, and then nothing of that board counts.
  campaign?: number
  run?: SavedRun
  result?: { level: number; moves: number; stars: number }
  spendHint?: boolean
  breakStreak?: boolean
  // A new game clears levels, stars, the streak and the run; coins, paid stars, looks, hints, the daily row, opened chests and settings stay.
  reset?: boolean
  claimDaily?: { date: string; doubled: boolean }
  buyHint?: boolean
  // The id of the win's doubling claim, taken before the video; a video that ends after another win pays nothing.
  doubleCoins?: number
  buyItem?: string
  equipItem?: string
  firstVisit?: string
}
export type Progress = {
  version: 5
  // Counts new games; a save without it is in its first campaign.
  campaign: number
  sound: boolean
  music: boolean
  vibration: boolean
  // Unset follows the system setting "reduce motion".
  reduceMotion?: boolean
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
  // The most stars already paid in coins per level. Kept apart from results so a new game never pays them again.
  paidStars: Record<number, number>
  owned: string[]
  equipped: Record<Slot, string>
  // Doubling claims handed out so far; it only grows, so every claim's id is unique.
  claimsIssued: number
  // The star coins of the won run in progress that a video can still double; it dies with that run.
  doubling?: { id: number; level: number; coins: number }
}

export const chestInterval = 10
export const chestCoins = 100
export const hintPrice = 20

export const progressKey = 'parcel-pull.save'
const key = progressKey
// Older builds only know these keys and discard what they cannot read, so this build imports the newest of them once
// and never writes either: the build with the move limit keeps version 4 in the profile key,
// the first 100-level build version 3 in the campaign key, the 40-level build versions 1 and 2.
const sources = [
  { key: 'parcel-pull.profile', versions: [4] },
  { key: 'parcel-pull.campaign', versions: [3] },
  { key: 'parcel-pull.progress', versions: [1, 2] },
]
const preferenceKey = 'parcel-pull.progress'
const preferenceNames = ['sound', 'music', 'vibration', 'reduceMotion', 'language'] as const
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
  const profiles = [key, ...sources.map((source) => source.key)]
  // Only the newest save moves, after the preferences: a transfer cut short leaves no save behind, so it repeats
  // instead of starting from an older one.
  const newest = profiles.filter((name) => readLocal(name) !== null).slice(0, 1)
  const names = [...preferenceNames.map((name) => `${preferenceKey}.${name}`), ...newest]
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

// A level completed beyond the unbroken row, such as one won in an older campaign, stays open too.
export function isOpenLevel(progress: Progress, id: number, lastLevel: number) {
  return id <= unlockedLevel(progress, lastLevel) || progress.results[id] !== undefined
}

export function readProgress(levels: readonly Level[]) {
  const empty: Progress = {
    version: 5, campaign: 0, sound: true, music: true, vibration: true, hints: 0, results: {}, streak: 0, coins: 0, chestsOpened: 0,
    paidStars: {}, owned: [], equipped: { ...defaultWardrobe.equipped }, claimsIssued: 0,
  }
  let raw: string | null
  let versions = [5]
  let imported = false
  let soundPreference: boolean | undefined
  let vibrationPreference: boolean | undefined
  let reduceMotionPreference: boolean | undefined
  let musicPreference: boolean | undefined
  let languagePreference: Language | undefined
  try {
    const saves = store()
    raw = saves.getItem(key)
    for (const source of sources) {
      if (raw !== null) break
      raw = saves.getItem(source.key)
      versions = source.versions
      imported = true
    }
    const sound = saves.getItem(`${preferenceKey}.sound`)
    const language = saves.getItem(`${preferenceKey}.language`)
    if (sound === 'true' || sound === 'false') soundPreference = sound === 'true'
    const music = saves.getItem(`${preferenceKey}.music`)
    if (music === 'true' || music === 'false') musicPreference = music === 'true'
    const vibration = saves.getItem(`${preferenceKey}.vibration`)
    if (vibration === 'true' || vibration === 'false') vibrationPreference = vibration === 'true'
    const reduceMotion = saves.getItem(`${preferenceKey}.reduceMotion`)
    if (reduceMotion === 'true' || reduceMotion === 'false') reduceMotionPreference = reduceMotion === 'true'
    if (language === 'en' || language === 'cs') languagePreference = language
  } catch {
    return { progress: empty, available: false, converted: false, fresh: false }
  }
  if (soundPreference !== undefined) empty.sound = soundPreference
  if (vibrationPreference !== undefined) empty.vibration = vibrationPreference
  if (musicPreference !== undefined) empty.music = musicPreference
  if (reduceMotionPreference !== undefined) empty.reduceMotion = reduceMotionPreference
  if (languagePreference !== undefined) empty.language = languagePreference
  if (raw === null) return { progress: empty, available: true, converted: false, fresh: true }

  let saved: unknown
  try {
    saved = JSON.parse(raw)
  } catch {
    return { progress: empty, available: true, converted: false, fresh: false }
  }

  if (!record(saved) || typeof saved.version !== 'number' || !versions.includes(saved.version) ||
      typeof saved.sound !== 'boolean' || !record(saved.results)) {
    return { progress: empty, available: true, converted: false, fresh: false }
  }

  const progress: Progress = { ...empty, sound: soundPreference ?? saved.sound }
  if (languagePreference === undefined && (saved.language === 'en' || saved.language === 'cs')) {
    progress.language = saved.language
  }
  for (const [storedId, result] of Object.entries(saved.results)) {
    const id = Number(storedId)
    const level = String(id) === storedId ? levels[id - 1] : undefined
    if (level && record(result) && typeof result.moves === 'number' && Number.isSafeInteger(result.moves) && result.moves > 0 &&
        typeof result.stars === 'number' && Number.isInteger(result.stars) && result.stars >= 1 && result.stars <= 3) {
      // A level can have a higher minimum than when the result was saved; the result stays and its moves rise to it.
      progress.results[level.id] = { moves: Math.max(result.moves, level.minimum), stars: result.stars }
      progress.paidStars[level.id] = result.stars
    }
  }

  if (saved.version === 5) {
    if (record(saved.paidStars)) {
      for (const [storedId, paid] of Object.entries(saved.paidStars)) {
        const id = Number(storedId)
        if (String(id) === storedId && levels[id - 1]?.id === id && typeof paid === 'number' && Number.isInteger(paid) &&
            paid >= 1 && paid <= 3) {
          progress.paidStars[id] = Math.max(paid, progress.paidStars[id] ?? 0)
        }
      }
    }
    const wardrobe = sanitizeWardrobe(saved.owned, saved.equipped)
    progress.owned = [...wardrobe.owned]
    progress.equipped = { ...wardrobe.equipped }
  }

  const count = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined
  const beforeChests = saved.version < 4
  // Profiles from before the chest get the coins of every chest they already passed, once, and start a fresh streak.
  progress.coins = (beforeChests ? undefined : count(saved.coins)) ??
    Math.floor(Object.keys(progress.results).length / chestInterval) * chestCoins
  progress.streak = (beforeChests ? undefined : count(saved.streak)) ?? 0
  const chestsPassed = Math.floor(Object.keys(progress.results).length / chestInterval)
  progress.chestsOpened = Math.max(chestsPassed, (beforeChests ? undefined : count(saved.chestsOpened)) ?? 0)
  const daily = saved.daily
  if (!beforeChests && record(daily) && isLocalDate(daily.date) && typeof daily.day === 'number' && Number.isInteger(daily.day) &&
      daily.day >= 1 && daily.day <= dailyRewards.length) {
    progress.daily = { date: daily.date, day: daily.day }
  }
  if (!beforeChests && isLocalDate(saved.firstVisit)) progress.firstVisit = saved.firstVisit

  if (saved.version === 1) {
    progress.hints = Math.min(3, Math.floor(Object.keys(progress.results).length / 3))
  } else if (typeof saved.hints === 'number' && Number.isInteger(saved.hints) && saved.hints >= 0 && saved.hints <= 3) {
    progress.hints = saved.hints
  }

  // A run saved by an older version is dropped once: its limits and bonus no longer exist.
  if (saved.version === 5 && record(saved.run)) {
    const run = saved.run
    const level = typeof run.level === 'number' ? levels[run.level - 1] : undefined
    if (level && isOpenLevel(progress, level.id, levels.length) &&
      validPositions(run.positions, level) && run.won === isWon(run.positions) &&
      Array.isArray(run.history) && run.history.every((state: unknown) => validPositions(state, level))) {
      progress.run = { level: level.id, positions: run.positions, history: run.history, won: run.won }
    }
  }
  if (saved.version === 5) {
    progress.campaign = count(saved.campaign) ?? 0
    progress.claimsIssued = count(saved.claimsIssued) ?? 0
  }
  const claim = saved.doubling
  if (saved.version === 5 && record(claim) && progress.run?.won && claim.level === progress.run.level &&
      typeof claim.coins === 'number' && Number.isInteger(claim.coins) && claim.coins > 0 && claim.coins <= 15 &&
      typeof claim.id === 'number' && Number.isSafeInteger(claim.id) && claim.id > 0) {
    progress.doubling = { id: claim.id, level: claim.level, coins: claim.coins }
    progress.claimsIssued = Math.max(progress.claimsIssued, claim.id)
  }
  return { progress, available: true, converted: imported, fresh: false }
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

export function writePreference<Name extends 'sound' | 'music' | 'vibration' | 'reduceMotion' | 'language'>(name: Name, value: NonNullable<Progress[Name]>) {
  try {
    store().setItem(`${preferenceKey}.${name}`, String(value))
    return true
  } catch {
    return false
  }
}

export function applyProgressChange(
  previous: Progress,
  { campaign, reset, claimDaily, doubleCoins, buyItem: itemToBuy, equipItem: itemToEquip, firstVisit, ...play }: ProgressChange,
) {
  const outdated = campaign !== undefined && campaign < previous.campaign
  const { run, result, spendHint, buyHint, breakStreak }: typeof play = outdated ? {} : play
  const progress: Progress = {
    ...(reset
      ? { ...previous, campaign: previous.campaign + 1, results: {}, streak: 0, run: undefined, doubling: undefined }
      : previous),
    ...(run && { run }),
    ...(firstVisit && { firstVisit }),
  }
  if (run && !run.won) progress.doubling = undefined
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
  let doubled = 0
  if (progress.doubling && progress.doubling.id === doubleCoins) {
    doubled = progress.doubling.coins
    progress.coins += doubled
    progress.doubling = undefined
  }
  const purchase = itemToBuy === undefined ? undefined : buyItem(progress.coins, progress.owned, itemToBuy)
  if (purchase) {
    progress.coins = purchase.coins
    progress.owned = purchase.owned
  }
  const wardrobe = itemToEquip === undefined ? undefined : equipItem(progress, itemToEquip)
  if (wardrobe) progress.equipped = { ...wardrobe.equipped }
  let starPay = 0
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
    const paid = progress.paidStars[result.level] ?? 0
    starPay = starCoins(paid, result.stars)
    progress.coins += starPay
    progress.paidStars = { ...progress.paidStars, [result.level]: Math.max(paid, result.stars) }
    progress.doubling = undefined
    if (starPay > 0) {
      progress.claimsIssued++
      progress.doubling = { id: progress.claimsIssued, level: result.level, coins: starPay }
    }
  }
  const completed = Object.keys(progress.results).length
  const chest = firstCompletion && completed % chestInterval === 0 && completed / chestInterval > progress.chestsOpened
  if (chest) {
    progress.coins += chestCoins
    progress.chestsOpened = completed / chestInterval
  }
  return { progress, outdated, spent, bought, dailyCoins, firstCompletion, chest, starCoins: starPay, doubled, purchased: purchase !== undefined }
}

export async function writeProgress(
  levels: readonly Level[],
  fallback: Progress,
  change: ProgressChange,
) {
  const write = () => {
    const latest = readProgress(levels)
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
