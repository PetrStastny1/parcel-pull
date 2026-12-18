import { GameAudio } from './game/audio.ts'
import { dailyOffer, dailyRewards, localDate } from './game/daily.ts'
import { isGateOpen, parcels, positionKey, pull, stars } from './game/logic/game.ts'
import type { DistanceTable, Level, Magnet, State } from './game/logic/game.ts'
import { boardPictures, createBoard, loadPictures } from './game/render/board.ts'
import type { Copy, TutorialFeature } from './game/render/board.ts'
import { freshRun, moveRun, undoRun } from './game/run.ts'
import { canWatchHintVideo, hintVideoPauseMs, nextReward } from './game/rewards.ts'
import type { SavedRun } from './game/run.ts'
import {
  applyProgressChange, canWriteProgress, chestCoins, chestInterval, hintPrice, isOpenLevel, progressKey, readProgress, unlockedLevel, useSaveStore,
  writePreference, writeProgress,
} from './game/storage.ts'
import type { ProgressChange } from './game/storage.ts'
import { browserLanguage, countedKey, translate } from './i18n/index.ts'
import type { Language, MessageKey } from './i18n/index.ts'
import { levels, loadDistances } from './levels/index.ts'
import { createPlatform } from './platform/index.ts'
import type { AdKind, AdOutcome, Platform } from './platform/contract.ts'
import { actionButton, dialogContent, showToast } from './ui/dialog.ts'
import { glassLook, setBackground, worldOf } from './ui/images.ts'
import { boardLook } from './ui/looks.ts'
import type { Pane } from './ui/dialog.ts'
import { boardFit } from './ui/scene.ts'
import { renderLeave, renderNewGame } from './ui/screens/confirm.ts'
import { renderDaily } from './ui/screens/daily.ts'
import { renderHint } from './ui/screens/hint.ts'
import { createHud } from './ui/screens/hud.ts'
import { createLevelsScreen } from './ui/screens/levels.ts'
import { renderPause } from './ui/screens/pause.ts'
import { renderSettings } from './ui/screens/settings.ts'
import { renderShop, resetShopPick } from './ui/screens/shop.ts'
import { renderLoadFailed } from './ui/screens/status.ts'
import { createTitleScreen } from './ui/screens/title.ts'
import { renderWon } from './ui/screens/won.ts'
import type { WonView } from './ui/screens/won.ts'
import './styles/tokens.css'
import './styles/base.css'
import './styles/board.css'
import './styles/hud.css'
import './styles/title.css'
import './styles/won.css'
import './styles/levels.css'
import './styles/shop.css'
import './styles/windows.css'

type Screen = 'loading' | 'menu' | 'game' | 'pause' | 'settings' | 'levels' | 'won' | 'hint' | 'ad' |
  'levelLoading' | 'loadFailed' | 'leave' | 'newGame' | 'daily' | 'shop'
type LevelPickerSource = Extract<Screen, 'menu' | 'pause' | 'won' | 'loadFailed'>

const dialogDismissals: Partial<Record<Screen, () => void>> = {
  pause: resume,
  settings: back,
  levels: back,
  shop: back,
  won: openMenu,
  hint: resume,
  leave: stay,
  newGame: cancelNewGame,
}
// Desktop Chrome has vibrate() without a motor, so the switch appears only on touch devices that offer the call.
const canVibrate = typeof navigator.vibrate === 'function' && matchMedia('(any-pointer: coarse)').matches

const app = document.querySelector<HTMLElement>('#app')
if (!app) throw new Error('Missing game mount')

let loaded = readProgress(levels)
const progress = loaded.progress
let storageAvailable = loaded.available && canWriteProgress()
let language = progress.language ?? browserLanguage(navigator.languages, navigator.language)
const copy: Copy = (key, values) => translate(language, key, values)
const audio = new GameAudio(import.meta.env.BASE_URL)
const systemReducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const maximum = levels.length
let run = progress.run ?? freshRun(levels[0])
let level = levels[run.level - 1]
// The campaign the board on screen was opened in; another tab can start a new one meanwhile.
let boardCampaign = progress.campaign
let distances: DistanceTable | undefined
let failedEntry: { id: number; reset: boolean } | undefined
let screen: Screen = 'loading'
let onTitle = true
let returnTo: LevelPickerSource = 'menu'
let leaveFrom: Screen = 'game'
let returnAction: MessageKey = 'levels'
let dialogReturnFocus: HTMLElement | undefined
let animationTimer: number | undefined
let pendingScreen: 'won' | undefined
let platform: Platform
let platformMuted = false
let adPlaying = false
// Portals count the first play from the player's first touch or key, not from the board that opens by itself.
let playerActed = false
let firstStartWaits = false
let updatingRun = false
let skipMoveAnimation = false
let levelEntered = false
let portalLoadingStopped = false
let levelAnnounced = false
let activeSince: number | undefined
let activeDuration = 0
let campaignJustCompleted = false
let chestJustOpened = false
// Which card of the win is on screen: its stars, then the chest, and at the campaign's end the finale.
let wonView: WonView = 'stars'
let justDoubled = false
// A watched video stands for the ad of this win, so the next level does not ask for another one.
let rewardedWatched = false
let wonCoins = 0
let doubledCoins = 0
// The doubling claim of the win on screen; another tab's newer win has another id and is not this window's to double.
let wonClaim: number | undefined
let doublingFailed = false
let celebrate = false
// The line above the board on the teaching levels.
const lessonKeys: Readonly<Record<number, MessageKey>> = {
  1: 'lesson-1', 2: 'lesson-2', 3: 'lesson-3', 41: 'lesson-41', 53: 'lesson-53', 65: 'lesson-65',
}
// How many of the first moves the hand points out; the third level has none, the player is to find the order.
const handMoves: Readonly<Record<number, number>> = { 1: 1, 2: 2, 41: 1, 53: 2, 65: 1 }
const newElements: Readonly<Record<number, readonly TutorialFeature[]>> = { 41: ['crate'], 53: ['toggle'], 65: ['switch', 'gate'] }
const usedHints = new Set<number>()
// When the last hint video was requested, in performance.now() time; the pause between two of them is in rewards.ts.
let lastHintVideoAt: number | undefined
let videoUnavailable = false
let dailyAdFailed = false
// The day the reward window shows; claiming pays that day even when midnight passes while the window is open.
let dailyShownFor = ''
let claimingHint = false
let hintMagnet: Magnet | undefined
// Focus moved by the game shows its ring only after keyboard input, so a click does not outshine the board.
let keyboardInput = false

const hud = createHud({ undo, restart, hint: openHint, home: requestHome, pause: () => pause() }, isCalm)
const { element: game, stage, lesson } = hud
const dialog = document.createElement('dialog')
dialog.className = 'game-dialog'
dialog.setAttribute('aria-labelledby', 'dialog-title')
const title = createTitleScreen()
const levelsScreen = createLevelsScreen(isCalm)
const hall = document.createElement('div')
hall.id = 'hall'
hall.setAttribute('aria-hidden', 'true')
app.append(hall, title.element, levelsScreen.element, game, dialog)
// The hall shifts against the mouse by 8 px at most; touch and reduced motion keep it still.
window.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || isCalm()) return
  hall.style.transform = `translate(${(event.clientX / window.innerWidth - 0.5) * -16}px, ${(event.clientY / window.innerHeight - 0.5) * -16}px)`
})
const portraitScreen = () => window.innerHeight > window.innerWidth * 1.05
const wornLook = () => boardLook(progress.equipped.parcel, progress.equipped.board)
const newBoard = () => createBoard(level, activate, { look: wornLook(), flipped: portraitScreen() })
applyMotion()
systemReducedMotion.addEventListener('change', applyMotion)
let board = newBoard()
stage.append(board.element)

async function save(change: ProgressChange) {
  if (change.run) progress.run = change.run
  const updated = storageAvailable
    ? await writeProgress(levels, progress, { campaign: boardCampaign, ...change })
    : { ...applyProgressChange(progress, change), available: false }
  storageAvailable = updated.available
  if (updated.outdated || updated.progress.campaign !== progress.campaign) progress.run = updated.progress.run
  progress.campaign = updated.progress.campaign
  progress.results = updated.progress.results
  progress.hints = updated.progress.hints
  progress.streak = updated.progress.streak
  progress.coins = updated.progress.coins
  progress.chestsOpened = updated.progress.chestsOpened
  progress.daily = updated.progress.daily
  progress.firstVisit = updated.progress.firstVisit
  progress.paidStars = updated.progress.paidStars
  progress.owned = updated.progress.owned
  progress.equipped = updated.progress.equipped
  progress.claimsIssued = updated.progress.claimsIssued
  progress.doubling = updated.progress.doubling
  updateHintButton()
  showLooks()
  return updated
}

// The equipped looks; the styles draw the board by them.
function showLooks() {
  document.documentElement.dataset.parcel = progress.equipped.parcel
  document.documentElement.dataset.board = progress.equipped.board
}

// The hall behind everything follows the orientation of the window.
let hallWorld = worldOf(level.id)
function showHall(world = hallWorld) {
  hallWorld = world
  setBackground(world, portraitScreen())
}

// Nothing happened in the game, so the turned board keeps the focus and the paid hint and announces nothing.
function turnBoard() {
  board.cancelDockAfterglows()
  const turned = newBoard()
  const sameMagnet = (element: Element | null | undefined) => element instanceof HTMLElement && board.element.contains(element)
    ? turned.element.querySelector<HTMLElement>(`[data-magnet="${element.dataset.magnet}"]`)
    : null
  const focused = sameMagnet(document.activeElement)
  const focusVisible = document.activeElement?.matches(':focus-visible')
  dialogReturnFocus = sameMagnet(dialogReturnFocus) ?? dialogReturnFocus
  board = turned
  stage.replaceChildren(board.element)
  board.loadPressed()
  board.show(run.positions)
  board.describe(copy, run.positions)
  showTutorial()
  if (hintMagnet) board.highlightHint(hintMagnet, copy('hintedMagnet'))
  focused?.focus({ focusVisible })
}

function layoutGame() {
  const { innerWidth: width, innerHeight: height } = window
  showHall()
  if (game.hidden) return
  // The mirrored board turns with the screen; the state is the same.
  if (board.flipped !== portraitScreen()) {
    turnBoard()
  }
  const fit = boardFit(width, height, board.columns, board.rows, lessonKeys[level.id] !== undefined)
  const root = document.documentElement
  root.dataset.orient = fit.layout === 'portrait' ? 'portrait' : 'land'
  root.dataset.layout = fit.layout
  root.toggleAttribute('data-snug', fit.snug)
  root.toggleAttribute('data-short', fit.short)
  root.toggleAttribute('data-lesson', lessonKeys[level.id] !== undefined)
  root.style.setProperty('--wing', `${fit.wing}px`)
  root.style.setProperty('--big', `${fit.big}px`)
  stage.style.left = `${fit.x}px`
  stage.style.top = `${fit.y}px`
  stage.style.width = `${fit.width}px`
  stage.style.height = `${fit.height}px`
  stage.style.setProperty('--cell', `${fit.cell}px`)
  lesson.style.top = `${fit.lesson.top}px`
  lesson.style.height = `${fit.lesson.height}px`
}

// Portals ask for silence during ads and in hidden tabs; their own mute switch silences the game as well.
function updateAudio() {
  audio.update(progress.sound, progress.music, !platformMuted && !document.hidden && !adPlaying)
}

function setSound(enabled: boolean) {
  progress.sound = enabled
  audio.unlock()
  updateAudio()
  if (storageAvailable) storageAvailable = writePreference('sound', enabled)
}

function setMusic(enabled: boolean) {
  progress.music = enabled
  audio.unlock()
  updateAudio()
  if (storageAvailable) storageAvailable = writePreference('music', enabled)
}

function setVibration(enabled: boolean) {
  progress.vibration = enabled
  if (storageAvailable) storageAvailable = writePreference('vibration', enabled)
  vibrate(20)
}

// The saved choice wins; with none, the system setting decides.
function isCalm() {
  return progress.reduceMotion ?? systemReducedMotion.matches
}

function applyMotion() {
  document.documentElement.toggleAttribute('data-calm', isCalm())
  if (isCalm()) hall.style.transform = ''
}

function setReduceMotion(enabled: boolean) {
  progress.reduceMotion = enabled
  applyMotion()
  if (storageAvailable) storageAvailable = writePreference('reduceMotion', enabled)
}

function setLanguage(selected: Language) {
  language = selected
  progress.language = selected
  if (storageAvailable) storageAvailable = writePreference('language', language)
  updateCopy()
  refreshBoard()
  renderDialog(false)
  dialog.querySelector<HTMLElement>('.segments [aria-pressed="true"]')?.focus()
}

// A short buzz backs up the sound on phones that can vibrate; reduced motion keeps the device still too.
function vibrate(pattern: number | number[]) {
  if (canVibrate && progress.vibration && !isCalm()) navigator.vibrate(pattern)
}

function eventContext() {
  return { level: level.id, moves: run.history.length }
}

function stopGameplay() {
  firstStartWaits = false
  if (activeSince === undefined) return
  activeDuration += performance.now() - activeSince
  activeSince = undefined
  platform.gameplayStop()
}

function startGameplay() {
  if (activeSince !== undefined || document.hidden || screen !== 'game') return
  firstStartWaits = !playerActed
  if (firstStartWaits) return
  activeSince = performance.now()
  levelEntered = true
  platform.gameplayStart()
  if (!levelAnnounced) {
    platform.record({ type: 'level_start', ...eventContext() })
    levelAnnounced = true
  }
  showHint()
}

function exitLevel() {
  stopGameplay()
  if (levelEntered && levelAnnounced && !run.won) platform.record({ type: 'level_exit', ...eventContext() })
  levelEntered = false
  levelAnnounced = false
}

function reportCompletion() {
  platform.recordCompletion?.(100 * Object.keys(progress.results).length / maximum)
}

// A dead end offers Undo instead of a hint: the hint would have no move to point at, so it charges and shows nothing.
function isDeadEnd() {
  return distances !== undefined && distances[positionKey(run.positions)] === undefined
}

function canUseFreeHint() {
  return level.id >= 4 && !isDeadEnd() && !usedHints.has(level.id) && progress.hints > 0
}

function canWatchVideo() {
  return level.id >= 6 && !isDeadEnd() && !usedHints.has(level.id) && platform.supportsAd('rewarded') &&
    canWatchHintVideo(lastHintVideoAt, performance.now())
}

function canBuyHint() {
  return level.id >= 4 && !isDeadEnd() && !usedHints.has(level.id) && progress.coins >= hintPrice
}

// In a dead end the hint window opens only to offer the way back.
function canOpenHint() {
  // A hint the hand already shows would be paid for twice.
  return level.id >= 4 && (isDeadEnd() || (handMagnet() === undefined && (canUseFreeHint() || canWatchVideo() || canBuyHint())))
}

function updateHintButton() {
  hud.hintButton.hidden = level.id < 4 || screen === 'loading'
  hud.hintButton.disabled = hud.hintButton.hidden || !canOpenHint()
}

function clearHint() {
  hintMagnet = undefined
  board.highlightHint()
}

// A paid hint stays until the next move that does something.
function showHint() {
  if (!hintMagnet) return
  const magnet = board.highlightHint(hintMagnet, copy('hintedMagnet'))
  if (magnet) hud.announce(copy('hintSuggestion', { magnet }))
}

function findHint() {
  const distance = distances?.[positionKey(run.positions)]
  if (distance === undefined || distance === 0) return undefined

  return level.magnets.find((magnet) => {
    const next = pull(level, run.positions, magnet)
    return distances?.[positionKey(next)] === distance - 1
  })
}

function openHint() {
  if (screen !== 'game' || updatingRun || animationTimer !== undefined || document.hidden || !canOpenHint()) return
  // There is no window in a dead end: the hint only points at Undo, free of charge.
  if (isDeadEnd()) {
    hud.nudgeUndo()
    audio.play('blocked')
    return
  }
  dialogReturnFocus = hud.hintButton
  stopGameplay()
  videoUnavailable = false
  screen = 'hint'
  renderDialog()
}

function rewardHint(magnet: Magnet, source: 'free' | 'rewarded' | 'coins') {
  usedHints.add(level.id)
  hintMagnet = magnet
  showHud()
  platform.record({ type: 'hint_use', source, ...eventContext() })
  updateHintButton()
  if (document.hidden) {
    screen = 'pause'
    updateAudio()
    renderDialog()
  } else {
    resume()
  }
}

async function useFreeHint() {
  if (screen !== 'hint' || claimingHint || document.hidden || !canUseFreeHint()) return
  const magnet = findHint()
  if (!magnet) return
  claimingHint = true
  const { spent, outdated } = await save({ spendHint: true })
  claimingHint = false
  if (outdated) dropBoard()
  else if (spent) rewardHint(magnet, 'free')
  else renderDialog()
}

async function buyHint() {
  if (screen !== 'hint' || claimingHint || document.hidden || !canBuyHint()) return
  const magnet = findHint()
  if (!magnet) return
  claimingHint = true
  const { bought, outdated } = await save({ buyHint: true })
  claimingHint = false
  if (outdated) dropBoard()
  else if (bought) rewardHint(magnet, 'coins')
  else renderDialog()
}

function today() {
  return localDate(new Date())
}

// Shows the day's reward when the title is reached; without saving it could be claimed again on every visit.
function offerDaily() {
  // Development builds let browser tests that do not cover the reward reach the title without it.
  if (import.meta.env.DEV && window.__parcelNoDailyReward) return false
  if (!storageAvailable || !dailyOffer(progress.daily, today()).claimable) return false
  // A new player goes straight from Play into the game; the row starts on a later day.
  if (!progress.daily && progress.firstVisit === today()) return false
  dailyAdFailed = false
  dailyShownFor = today()
  screen = 'daily'
  updateAudio()
  renderDialog()
  return true
}

async function claimDaily(doubled: boolean) {
  if (screen !== 'daily' || updatingRun) return
  const source = dialog.querySelector('.daily-day[aria-current]')?.getBoundingClientRect()
  updatingRun = true
  const { dailyCoins } = await save({ claimDaily: { date: dailyShownFor, doubled } })
  updatingRun = false
  screen = 'menu'
  updateAudio()
  renderDialog()
  if (dailyCoins === 0) return
  audio.play('daily', 0.7)
  flyCoins(source)
}

async function doubleDaily() {
  if (screen !== 'daily' || updatingRun || document.hidden || !platform.supportsAd('rewarded')) return
  // Another tab may have claimed the day meanwhile; then there is nothing left to double.
  if (!dailyOffer(progress.daily, dailyShownFor).claimable) {
    screen = 'menu'
    updateAudio()
    renderDialog()
    return
  }
  const outcome = await playAd('rewarded')
  screen = 'daily'
  if (outcome === 'completed') {
    await claimDaily(true)
    return
  }
  dailyAdFailed = true
  updateAudio()
  renderDialog()
  showToast(copy('videoUnavailable'))
}

function flyCoins(source: DOMRect | undefined) {
  const counter = title.coinsPill()
  if (!counter) return
  const pulse = () => counter.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' })
  if (isCalm()) return
  const target = counter.getBoundingClientRect()
  const from = source ?? new DOMRect(innerWidth / 2, innerHeight / 2, 0, 0)
  const dx = target.left + target.width / 2 - (from.left + from.width / 2)
  const dy = target.top + target.height / 2 - (from.top + from.height / 2)
  for (let index = 0; index < 8; index++) {
    const coin = document.createElement('span')
    coin.className = 'coin-flight'
    coin.setAttribute('aria-hidden', 'true')
    coin.style.left = `${from.left + from.width / 2}px`
    coin.style.top = `${from.top + from.height / 2}px`
    document.body.append(coin)
    const spread = (index - 3.5) * 10
    const flight = coin.animate([
      { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
      { transform: `translate(calc(-50% + ${spread}px), calc(-50% - 36px)) scale(1)`, opacity: 1, offset: 0.25 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.7)`, opacity: 1 },
    ], { duration: 760, delay: index * 55, easing: 'cubic-bezier(.5, 0, .75, 1)', fill: 'backwards' })
    flight.finished.then(() => {
      coin.remove()
      pulse()
    }, () => coin.remove())
  }
}

function startHintVideoPause() {
  lastHintVideoAt = performance.now()
  window.setTimeout(endHintVideoPause, hintVideoPauseMs)
}

// The offer returns by itself, both on the button and in a hint window that stayed open over the pause.
function endHintVideoPause() {
  lastHintVideoAt = undefined
  videoUnavailable = false
  updateHintButton()
  if (screen !== 'hint' || claimingHint) return
  refreshDialog()
}

// Draws the open window again with the scroll and the focus where they were; Safari does not focus a button on a tap,
// so the caller may name the one the player pressed.
function refreshDialog(pressed?: string) {
  const focused = pressed ?? dialog.querySelector<HTMLElement>('[data-action]:focus')?.dataset.action
  const listTop = dialog.querySelector('.dialog-details')?.scrollTop ?? 0
  const dialogTop = dialog.scrollTop
  renderDialog()
  dialog.scrollTop = dialogTop
  const list = dialog.querySelector('.dialog-details')
  if (list) list.scrollTop = listTop
  if (focused) dialog.querySelector<HTMLElement>(`[data-action="${focused}"]`)?.focus({ preventScroll: true })
}

async function watchVideo() {
  if (screen !== 'hint' || claimingHint || document.hidden || !canWatchVideo()) return
  const magnet = findHint()
  if (!magnet) return
  const outcome = await playAd('rewarded')
  // The pause between hint videos runs from the end of the video, not from its request.
  startHintVideoPause()
  if (outcome === 'completed') {
    rewardHint(magnet, 'rewarded')
  } else {
    videoUnavailable = true
    screen = 'hint'
    updateAudio()
    updateHintButton()
    renderDialog()
    showToast(copy('videoUnavailable'))
  }
}

async function playAd(placement: AdKind) {
  screen = 'ad'
  renderDialog()
  platform.record({ type: 'ad_request', placement, ...eventContext() })
  let outcome: AdOutcome
  let pending = true
  try {
    outcome = await platform.requestAd(placement, () => {
      // A portal that reports the start after the end must not leave the game silent.
      if (!pending) return
      adPlaying = true
      updateAudio()
    })
  } catch {
    outcome = 'error'
  }
  pending = false
  adPlaying = false
  updateAudio()
  platform.record({ type: 'ad_outcome', placement, outcome, ...eventContext() })
  return outcome
}

function canDoubleCoins() {
  return wonClaim !== undefined && progress.doubling?.id === wonClaim && !doublingFailed && platform.supportsAd('rewarded')
}

async function doubleCoins() {
  if (screen !== 'won' || document.hidden) return
  const claim = wonClaim
  // Another tab may have used or replaced the claim meanwhile; then there is nothing left to double.
  if (!canDoubleCoins()) {
    renderDialog()
    return
  }
  const outcome = await playAd('rewarded')
  let doubled = 0
  if (outcome === 'completed') {
    rewardedWatched = true
    doubled = (await save({ doubleCoins: claim })).doubled
    doubledCoins = doubled
  }
  // A video that ends badly, or one whose claim lapsed meanwhile, pays nothing and says so.
  doublingFailed = doubled === 0
  justDoubled = doubled > 0
  screen = 'won'
  updateAudio()
  renderDialog()
  justDoubled = false
  if (doubled > 0) {
    audio.play('daily')
    vibrate(20)
  } else {
    showToast(copy('videoUnavailable'))
  }
}

// The chest's coins were paid with the win; the card only shows them.
function openChest() {
  if (screen !== 'won' || wonView !== 'stars') return
  wonView = 'chest'
  celebrate = true
  audio.play('chest')
  vibrate(20)
  renderDialog()
}

async function nextLevel() {
  if (screen !== 'won' || document.hidden) return
  const next = level.id + 1
  if (platform.supportsAd('interstitial') && !rewardedWatched) await playAd('interstitial')
  await enter(next, true)
}

function updateCopy() {
  document.documentElement.lang = language
  document.title = copy('title')
  hud.translate(copy, level.id)
}

let hudTimers: number[] = []

// While a ride runs, the goals and the purse still show what was there before it.
function showHud(positions = run.positions, coins = progress.coins) {
  for (const timer of hudTimers) window.clearTimeout(timer)
  drawHud(positions, coins)
}

function drawHud(positions: State, coins: number) {
  const moves = run.history.length
  const earned = stars(level, moves)
  const threeStars = level.minimum
  const twoStars = level.minimum + 2
  const limit = earned === 3 ? threeStars : twoStars
  const lessonKey = lessonKeys[level.id]
  hud.show(copy, {
    moves,
    cargo: parcels.filter((parcel) => level.initial[parcel] >= 0).map((parcel) => ({ parcel, delivered: positions[parcel] < 0 })),
    remaining: remainingParcels(),
    stars: earned,
    goal: earned === 1 ? copy('starsAnyMoves') : copy(countedKey(language, 'starsUpTo', limit), { count: limit }),
    gauge: { used: moves, total: twoStars, threeStars },
    coins,
    canUndo: moves > 0,
    deadEnd: isDeadEnd(),
    hint: { stock: progress.hints, price: hintPrice, video: progress.hints === 0 && progress.coins < hintPrice && canWatchVideo() },
    lesson: lessonKey && copy(lessonKey),
  })
}

function remainingParcels() {
  return parcels.filter((parcel) => run.positions[parcel] >= 0).length
}

function refreshBoard(previous?: State, magnet?: Magnet, motion?: 'ride' | number, announcement = '', coinsBefore = progress.coins) {
  const count = remainingParcels()
  const deadEnd = isDeadEnd()
  const timing = board.show(run.positions, previous, magnet, motion)
  if (previous && motion === 'ride') {
    const { docked, busy } = timing
    showHud(previous, coinsBefore)
    hudTimers = [window.setTimeout(drawHud, docked ?? busy, run.positions, coinsBefore), window.setTimeout(showHud, busy)]
  } else showHud()
  updateHintButton()
  showTutorial()
  const positions = board.describe(copy, run.positions)
  hud.announce([announcement, copy('remaining', { count }), deadEnd ? copy('deadEnd') : '', positions].filter(Boolean).join(' '))
  return timing
}

// The magnet the hand points at: only on the first moves of a teaching board, and never in a dead end.
function handMagnet() {
  const moves = handMoves[level.id]
  if (moves === undefined || run.history.length >= moves || isDeadEnd()) return undefined
  return findHint()
}

function showTutorial() {
  board.tutorial(handMagnet(), run.history.length === 0 ? newElements[level.id] : [])
}

// Keeps a press from acting while a save is under way.
function unlessSaving(handler: () => void) {
  return () => {
    if (!updatingRun && !claimingHint) handler()
  }
}

function earnedStars() {
  return Object.values(progress.results).reduce((sum, result) => sum + result.stars, 0)
}

// The levels left to the next chest that pays; a new game reaches the chests opened before it without pay.
function levelsToChest() {
  const completed = Object.keys(progress.results).length
  const next = (Math.max(progress.chestsOpened, Math.floor(completed / chestInterval)) + 1) * chestInterval
  return next <= maximum ? next - completed : undefined
}

function renderTitle(focus: boolean) {
  const completed = Object.keys(progress.results).length
  title.render(copy, {
    loading: screen === 'loading',
    started: Boolean(progress.run) || completed > 0,
    nextLevel: continueTarget(),
    stars: earnedStars(),
    starTotal: maximum * 3,
    streak: progress.streak,
    coins: progress.coins,
    levelsToChest: levelsToChest(),
    nextLook: nextReward(progress.owned),
    notice: storageAvailable ? '' : copy('progressUnavailable'),
  }, {
    play: unlessSaving(continueGame),
    levels: unlessSaving(() => openLevels('menu')),
    settings: unlessSaving(() => openSettings('menu')),
    shop: unlessSaving(() => openShop('menu')),
  })
  if (focus) title.focus(keyboardInput)
}

// The title's small board is drawn again only when a look, the turn of the screen or the motion setting changes it.
let previewKey = ''
function updatePreview() {
  if (screen === 'loading' || title.element.hidden) {
    title.hidePreview()
    previewKey = ''
    return
  }
  const flipped = portraitScreen()
  const still = isCalm()
  const key = [progress.equipped.parcel, progress.equipped.board, flipped, still].join()
  if (key === previewKey) return
  previewKey = key
  title.showPreview(wornLook(), flipped, still)
}

// The level Continue opens: a board with moves on it, else the first one not finished; none once the campaign is done.
function continueTarget() {
  if (progress.run && !progress.run.won && progress.run.history.length > 0) return progress.run.level
  return levels.find((candidate) => !progress.results[candidate.id])?.id
}

// The level the picker opens on: the first one not finished yet; the last one once the campaign is done.
function upcomingLevel() {
  return levels.find((candidate) => !progress.results[candidate.id])?.id ?? maximum
}

function renderLevelsScreen() {
  const unlocked = unlockedLevel(progress, maximum)
  const upcoming = levels.find(({ id }) => id <= unlocked && !progress.results[id])
  levelsScreen.render(copy, {
    entries: levels.map((candidate) => ({
      id: candidate.id,
      stars: progress.results[candidate.id]?.stars ?? 0,
      open: isOpenLevel(progress, candidate.id, maximum),
      upcoming: candidate === upcoming,
    })),
    stars: earnedStars(),
    starTotal: maximum * 3,
  }, { back, enter: (id) => void enter(id), showWorld: showHall })
}

// The whole campaign is done and this win is its last board.
function isFinal() {
  return Object.keys(progress.results).length === maximum && (level.id === maximum || campaignJustCompleted)
}

function renderScreen(pane: Pane) {
  switch (screen) {
    case 'hint': return renderHint(pane, {
      stock: progress.hints,
      coins: progress.coins,
      price: hintPrice,
      canUseStock: canUseFreeHint(),
      canBuy: canBuyHint(),
      canWatch: canWatchVideo() && !videoUnavailable,
    }, { useStock: () => void useFreeHint(), buy: () => void buyHint(), watch: () => void watchVideo(), resume })
    case 'daily': return renderDaily(pane, {
      today: dailyOffer(progress.daily, dailyShownFor).day,
      rewards: dailyRewards,
      canDouble: platform.supportsAd('rewarded') && !dailyAdFailed,
    }, { claim: () => void claimDaily(false), double: () => void doubleDaily() })
    case 'pause': return renderPause(pane, { music: progress.music, sound: progress.sound }, {
      resume, levels: () => openLevels('pause'), home: requestHome, settings: () => openSettings('pause'), setMusic, setSound,
    })
    case 'leave': return renderLeave(pane, { leave: () => void leaveLevel(), stay })
    case 'newGame': return renderNewGame(pane, { startOver: () => void startOver(), cancel: cancelNewGame })
    case 'settings': return renderSettings(pane, {
      music: progress.music, sound: progress.sound, vibration: canVibrate ? progress.vibration : undefined,
      reduceMotion: isCalm(), language,
    }, { setMusic, setSound, setVibration, setReduceMotion, setLanguage, newGame: requestNewGame })
    case 'shop': return renderShop(pane, progress, { choose: (id) => void chooseLook(id) })
    case 'loadFailed': return renderLoadFailed(pane, { retry: retryEntry, home: openMenu })
    case 'won': {
      const waiting = chestJustOpened && wonView === 'stars'
      return renderWon(pane, {
        view: wonView,
        language,
        stars: stars(level, run.history.length),
        moves: run.history.length,
        threeStarsAt: level.minimum,
        starTotal: earnedStars(),
        starMaximum: maximum * 3,
        earnedCoins: wonCoins,
        doubledCoins,
        balance: progress.coins - (waiting ? chestCoins : 0),
        doubling: canDoubleCoins() ? progress.doubling?.coins : undefined,
        chestCoins,
        chestWaiting: waiting,
        nextLook: nextReward(progress.owned),
        levelsToChest: levelsToChest(),
        streak: progress.streak,
        hasNext: !isFinal() && level.id < maximum && isOpenLevel(progress, level.id + 1, maximum),
        isFinal: isFinal(),
        celebrate,
        justDoubled,
      }, {
        next: () => void nextLevel(),
        openChest,
        finish: () => { wonView = 'final'; renderDialog() },
        replay: () => void enter(level.id, true),
        levels: () => openLevels('won'),
        home: openMenu,
        double: () => void doubleCoins(),
        shop: () => openShop('won'),
      })
    }
  }
}

const swapDuration = 160

// The closing window fades out as a copy, so the real one is gone at once and input is free from the first frame.
function fadeOutDialog() {
  if (isCalm()) return
  const ghost = dialog.cloneNode(true) as HTMLDialogElement
  ghost.className = 'game-dialog dialog-ghost'
  ghost.removeAttribute('aria-labelledby')
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  for (const element of ghost.querySelectorAll('[id]')) element.removeAttribute('id')
  const veil = document.createElement('div')
  veil.className = 'veil-ghost'
  veil.dataset.screen = dialog.dataset.screen
  veil.setAttribute('aria-hidden', 'true')
  document.body.append(veil, ghost)
  window.setTimeout(() => {
    ghost.remove()
    veil.remove()
  }, swapDuration)
}

// The old screen goes at once and the new one fades in and rises 8 px.
function enterScreen(element: HTMLElement) {
  if (isCalm()) return
  element.animate(
    [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
    { duration: 200, easing: 'cubic-bezier(.22, .8, .26, 1)' },
  )
}

function renderDialog(focus = true) {
  const visible = screen === 'levels' ? levelsScreen.element : onTitle ? title.element : game
  const changed = visible.hidden
  title.element.hidden = visible !== title.element
  levelsScreen.element.hidden = visible !== levelsScreen.element
  game.hidden = visible !== game
  // The hall is sharp in the game and pushed back by a still layer of light in the menus and the shop.
  document.documentElement.dataset.haze = screen === 'levels' || screen === 'shop' ? 'menu' : onTitle ? 'home' : 'none'
  if (changed) enterScreen(visible)
  audio.setTrack(onTitle && screen !== 'levelLoading' ? 'menu' : 'gameplay')
  layoutGame()
  updatePreview()
  if (screen === 'levels') {
    if (dialog.open) dialog.close()
    renderLevelsScreen()
    if (focus) levelsScreen.focus()
    return
  }
  showHall(worldOf(onTitle ? continueTarget() ?? maximum : level.id))
  if (screen === 'game' || screen === 'menu' || screen === 'loading') {
    if (dialog.open) {
      fadeOutDialog()
      dialog.close()
    }
    if (onTitle) renderTitle(focus)
    return
  }
  if (onTitle) renderTitle(false)
  const screenTitle: Record<Exclude<Screen, 'game' | 'menu' | 'loading' | 'levels'>, MessageKey> = {
    pause: 'pause', settings: 'settings', won: wonView === 'final' ? 'gameWon' : wonView === 'chest' ? 'chestTitle' : 'levelWon', hint: 'hint', ad: 'adWaiting',
    levelLoading: 'levelLoading', loadFailed: 'levelLoadFailed', leave: 'leaveLevel', newGame: 'newGameTitle', daily: 'dailyReward',
    shop: 'shop',
  }
  const swapping = dialog.open && dialog.dataset.screen !== screen
  dialog.dataset.screen = screen
  const { details, actions: buttons } = dialogContent(dialog, copy, screenTitle[screen], { count: level.id }, {
    dismiss: dialogDismissals[screen] ? dismissDialog : undefined,
    // The arrow names the step back when another window waits underneath; over the board or the title the cross is enough.
    back: screen === 'shop' ? back : undefined,
  })
  const add = (key: MessageKey, handler: () => void, primary = false) => {
    const button = actionButton(copy(key), unlessSaving(handler), primary)
    button.dataset.action = key
    buttons.append(button)
    return button
  }
  dialog.toggleAttribute('data-celebrate', screen === 'won' && celebrate)
  renderScreen({ copy, details, actions: buttons, add })

  celebrate = false
  // An empty container would keep the heading's bottom margin and pad the card below its last line.
  for (const container of [details, buttons]) if (!container.hasChildNodes()) container.remove()
  if (!dialog.open) dialog.showModal()
  if (swapping) {
    dialog.dataset.swap = ''
    window.setTimeout(() => delete dialog.dataset.swap, swapDuration)
  }
  if (focus) {
    const action = dialog.querySelector<HTMLElement>('.primary') ??
      dialog.querySelector<HTMLElement>('.dialog-actions button, .switch-row')
    const target = action ?? dialog.querySelector('h1')
    if (target && !action) target.tabIndex = -1
    // showModal focuses the first button as a keyboard focus would; a pointer or touch player gets no ring.
    if (!keyboardInput && document.activeElement === target) target?.blur()
    target?.focus({ focusVisible: keyboardInput })
  }
}

function openMenu() {
  exitLevel()
  onTitle = true
  screen = 'menu'
  if (!offerDaily()) renderDialog()
}

function openLevels(from: LevelPickerSource, opener: MessageKey = 'levels') {
  returnTo = from
  returnAction = opener
  screen = 'levels'
  showHall(levelsScreen.show(upcomingLevel()))
  renderDialog()
}

function openShop(from: 'menu' | 'won') {
  resetShopPick()
  returnTo = from
  returnAction = 'shop'
  screen = 'shop'
  renderDialog()
}

// Buying a look puts it on at once; one already owned is only put on.
async function chooseLook(id: string) {
  if (screen !== 'shop' || updatingRun) return
  updatingRun = true
  const { purchased } = await save({ buyItem: id, equipItem: id })
  updatingRun = false
  if (purchased) {
    audio.play('chest')
    vibrate(20)
  }
  refreshDialog(id)
}

function openSettings(from: 'menu' | 'pause') {
  returnTo = from
  returnAction = 'settings'
  screen = 'settings'
  renderDialog()
}

function back() {
  const action = returnAction
  screen = returnTo
  renderDialog(false)
  const source = onTitle && screen === 'menu' ? title.element : dialog
  source.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)?.focus()
}

// Leaving a board that is in play asks first, because leaving throws its moves away; otherwise home is one step.
function requestHome() {
  if (updatingRun || claimingHint) return
  // During a ride or the flash of a win the result is still to come.
  if (screen === 'game' && animationTimer !== undefined) return
  if (onTitle || run.won || run.history.length === 0) {
    openMenu()
    return
  }
  if (screen === 'game') {
    stopGameplay()
    dialogReturnFocus = hud.homeButton
  }
  leaveFrom = screen
  screen = 'leave'
  renderDialog()
}

function stay() {
  if (screen !== 'leave') return
  if (leaveFrom === 'game') {
    resume()
    return
  }
  screen = leaveFrom
  renderDialog(false)
  dialog.querySelector<HTMLButtonElement>('[data-action="menu"], [data-action="home"]')?.focus()
}

async function leaveLevel() {
  if (screen !== 'leave' || updatingRun) return
  exitLevel()
  clearHint()
  updatingRun = true
  // Leaving a board in play discards the attempt like Restart, but it also ends the win streak, which Restart keeps.
  run = freshRun(level)
  await save({ run, breakStreak: true })
  updatingRun = false
  refreshBoard()
  openMenu()
}

// The board on screen belongs to a campaign that a new game in another tab has ended; the title offers the new one.
function dropBoard() {
  updatingRun = false
  pendingScreen = undefined
  clearHint()
  openMenu()
}

function requestNewGame() {
  if (screen !== 'settings') return
  screen = 'newGame'
  renderDialog()
}

function cancelNewGame() {
  if (screen !== 'newGame') return
  screen = 'settings'
  renderDialog(false)
  dialog.querySelector<HTMLButtonElement>('[data-action="newGame"]')?.focus()
}

async function startOver() {
  if (screen !== 'newGame' || updatingRun) return
  updatingRun = true
  progress.run = undefined
  await save({ reset: true })
  updatingRun = false
  await enter(1, true)
}

function resume() {
  if (document.hidden || claimingHint || (screen !== 'pause' &&
      screen !== 'hint' && screen !== 'ad' && screen !== 'leave')) return
  screen = 'game'
  updateAudio()
  renderDialog()
  startGameplay()
  if (dialogReturnFocus?.isConnected && !dialogReturnFocus.matches(':disabled')) {
    dialogReturnFocus.focus({ focusVisible: keyboardInput })
  } else {
    board.focus(keyboardInput)
  }
}

function pause(fromVisibility = false) {
  if (screen !== 'game') return
  if ((animationTimer !== undefined || updatingRun) && !fromVisibility) return
  stopGameplay()
  dialogReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
  screen = 'pause'
  renderDialog()
}

// A stalled request would otherwise leave the input-blocking loading dialog open with no way out.
const loadTimeoutMs = 10_000

function loadTable(entered: Level) {
  let timer: number | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error(`Level ${entered.id} table timed out`)), loadTimeoutMs)
  })
  // Once the race settles, a late table from this attempt resolves into nothing and cannot activate the board.
  return Promise.race([loadDistances(entered), timeout]).finally(() => window.clearTimeout(timer))
}

// The pictures the first download leaves out, fetched once the board is playable: the result, the other pieces, the next world.
function loadAhead(pieces: readonly string[]) {
  board.loadPressed()
  const nextWorld = worldOf(Math.min(level.id + 1, maximum))
  void loadPictures([
    glassLook.star(true), glassLook.star(false), glassLook.chest(false), glassLook.chest(true),
    ...pieces, glassLook.background(nextWorld, portraitScreen()),
  ], loadTimeoutMs)
}

async function enter(id: number, reset = false) {
  if (updatingRun) return
  updatingRun = true
  // The gameplay loop is chosen before the tap unlocks audio, so the menu loop never starts on the way out of the title.
  audio.setTrack('gameplay')
  audio.unlock()
  const afterAd = screen === 'ad'
  const entered = levels[id - 1]
  // A fast table load keeps the previous screen; only a slow one shows the loading dialog.
  const slowLoad = window.setTimeout(() => {
    if (screen === 'loading') return
    screen = 'levelLoading'
    updateAudio()
    renderDialog()
  }, 200)
  let loaded: [DistanceTable, string[]]
  const pictures = boardPictures(entered, wornLook(), portraitScreen())
  try {
    loaded = await Promise.all([loadTable(entered), loadPictures([glassLook.background(worldOf(entered.id), portraitScreen()), ...pictures.first], loadTimeoutMs)])
    // The level can be played without its background, but not without a piece.
    const pieces = loaded[1].filter((picture) => pictures.first.includes(picture))
    if (pieces.length) throw new Error(`Pictures failed to load: ${pieces.join(', ')}`)
  } catch (error) {
    window.clearTimeout(slowLoad)
    failedEntry = { id, reset }
    updatingRun = false
    screen = 'loadFailed'
    updateAudio()
    renderDialog()
    reportError(error)
    return
  }
  window.clearTimeout(slowLoad)
  failedEntry = undefined
  const [table, missing] = loaded
  if (missing.length) reportError(new Error(`Pictures failed to load: ${missing.join(', ')}`))
  if (!afterAd) exitLevel()
  clearHint()
  dialogReturnFocus = undefined
  // A new game in another tab may have locked the level since this tab offered it.
  if (!isOpenLevel(progress, id, maximum)) {
    updatingRun = false
    openMenu()
    return
  }
  level = entered
  distances = table
  run = !reset && progress.run?.level === id && !progress.run.won ? progress.run : freshRun(level)
  boardCampaign = progress.campaign
  const saved = save({ run })
  board.cancelDockAfterglows()
  showHall(worldOf(level.id))
  board = newBoard()
  stage.replaceChildren(board.element)
  updateCopy()
  refreshBoard()
  if ((await saved).outdated) {
    dropBoard()
    return
  }
  levelEntered = true
  levelAnnounced = false
  activeDuration = 0
  campaignJustCompleted = false
  chestJustOpened = false
  wonView = 'stars'
  rewardedWatched = false
  wonClaim = undefined
  updatingRun = false
  onTitle = false
  screen = document.hidden ? 'pause' : 'game'
  videoUnavailable = false
  updateAudio()
  renderDialog()
  if (screen === 'game' && !isCalm()) board.arrive()
  window.setTimeout(() => loadAhead(pictures.later), 300)
  // Portals treat loading as finished only once a playable board is on screen, not at the menu.
  if (!portalLoadingStopped) {
    portalLoadingStopped = true
    platform.loadingStop()
  }
  if (screen === 'game') {
    startGameplay()
    board.focus(keyboardInput)
  }
}

function retryEntry() {
  if (screen === 'loadFailed' && failedEntry) void enter(failedEntry.id, failedEntry.reset)
}

// Takes over what another tab has saved.
function readSaved() {
  if (!storageAvailable) return
  const latest = readProgress(levels)
  if (!latest.available) return
  // A tab on the title has no board of its own in play, so it goes on with the one saved last.
  if (latest.progress.campaign !== progress.campaign || (onTitle && !updatingRun)) progress.run = latest.progress.run
  progress.campaign = latest.progress.campaign
  progress.hints = latest.progress.hints
  progress.results = latest.progress.results
  progress.streak = latest.progress.streak
  progress.coins = latest.progress.coins
  progress.chestsOpened = latest.progress.chestsOpened
  progress.daily = latest.progress.daily
  progress.firstVisit = latest.progress.firstVisit
  progress.paidStars = latest.progress.paidStars
  progress.owned = latest.progress.owned
  progress.equipped = latest.progress.equipped
  progress.claimsIssued = latest.progress.claimsIssued
  progress.doubling = latest.progress.doubling
}

function continueGame() {
  readSaved()
  const target = continueTarget()
  if (target !== undefined) void enter(target)
  else openLevels('menu', 'continue')
}

let winFlashing = false

function finishAnimation(playWin = true) {
  window.clearTimeout(animationTimer)
  animationTimer = undefined
  if (!pendingScreen || updatingRun) return
  if (pendingScreen === 'won' && playWin && !winFlashing) {
    // Time 0 of the win: the flash runs over the board for 750 ms, then the result takes over.
    celebrate = true
    audio.play('win')
    // One soft click per star as it drops into the result, in step with the star animation.
    const earned = stars(level, run.history.length)
    for (let index = 0; index < earned; index++) audio.play('star', 0.75 + 0.15 + index * 0.16)
    vibrate([15, 60, 15])
    if (!isCalm()) {
      winFlashing = true
      board.flash(750)
      animationTimer = window.setTimeout(finishAnimation, 750)
      return
    }
  }
  winFlashing = false
  const result = pendingScreen
  pendingScreen = undefined
  screen = result
  renderDialog()
}

function lock(duration: number) {
  if (duration === 0) finishAnimation()
  else animationTimer = window.setTimeout(finishAnimation, duration)
}

async function activate(magnet: Magnet) {
  if (screen !== 'game' || updatingRun || animationTimer !== undefined || document.hidden) return
  audio.unlock()
  const previous = run.positions
  const target = magnet.parcel
  const mismatch = target ? parcels.find((parcel) => parcel !== target && previous[parcel] === magnet.lane[0]) : undefined
  const movedRun = moveRun(level, run, magnet)
  const positions = movedRun.positions
  const blocked = movedRun === run
  if (blocked) {
    const movementTime = isCalm() ? 0 : 220
    board.pulse(magnet, true, movementTime || 120, mismatch, isCalm())
    audio.play('blocked')
    vibrate([8, 40, 8])
    refreshBoard(undefined, undefined, undefined, copy('noMove'))
    lock(movementTime)
    return
  }
  updatingRun = true
  skipMoveAnimation = false
  clearHint()
  const delivered = parcels.filter((parcel) => positions[parcel] < 0 && previous[parcel] >= 0).length
  const moved = parcels.filter((parcel) => positions[parcel] >= 0 && positions[parcel] !== previous[parcel]).length
  const wasDeadEnd = isDeadEnd()
  run = movedRun
  const result = run.won ? { level: level.id, moves: run.history.length, stars: stars(level, run.history.length) } : undefined
  if (result) {
    pendingScreen = 'won'
    stopGameplay()
  }
  const coinsBefore = progress.coins
  const { firstCompletion, chest, starCoins, outdated } = await save({ run, result })
  updatingRun = false
  if (outdated) {
    dropBoard()
    return
  }

  if (result) {
    chestJustOpened = chest
    wonView = 'stars'
    rewardedWatched = false
    wonCoins = starCoins
    doubledCoins = 0
    wonClaim = progress.doubling?.id
    doublingFailed = false
    campaignJustCompleted = firstCompletion && Object.keys(progress.results).length === maximum
    platform.record({ type: 'level_win', durationMs: Math.round(activeDuration), ...eventContext() })
    if (firstCompletion) reportCompletion()
  } else if (isDeadEnd() && !wasDeadEnd) {
    platform.record({ type: 'level_blocked', ...eventContext() })
  }

  const animate = screen === 'game' && !document.hidden && !skipMoveAnimation
  const gateOpen = isGateOpen(level, positions)
  const announcement = [
    moved ? copy('moved', { count: moved }) : '',
    delivered ? copy('delivered', { count: delivered }) : '',
    positions.crate !== previous.crate ? copy('crateMoved') : '',
    gateOpen === isGateOpen(level, previous) ? '' : copy(gateOpen ? 'gateOpened' : 'gateClosed'),
  ].filter(Boolean).join(' ')
  const { busy, docked } = refreshBoard(previous, magnet, animate && !isCalm() ? 'ride' : undefined, announcement, coinsBefore)
  if (animate) {
    board.pulse(magnet, false, busy || 120, mismatch, isCalm())
    audio.play('move')
    // The delivery sound has its own 120 ms of lead, so it starts that much earlier than the parcel enters the dock.
    if (delivered) audio.play('delivery', Math.max(0, (docked ?? 0) - 120) / 1000)
    if (positions.polarity !== previous.polarity || gateOpen !== isGateOpen(level, previous)) audio.play('toggle', busy / 1000)
    // A plain move stays still; only a delivery gives a short buzz.
    if (delivered) window.setTimeout(() => vibrate(15), docked ?? 0)
    lock(busy)
  } else finishAnimation(false)
}

async function restore(restoredRun: SavedRun, animate: boolean, duration = 120) {
  updatingRun = true
  clearHint()
  const previous = run.positions
  run = restoredRun
  const { outdated } = await save({ run })
  updatingRun = false
  if (outdated) {
    dropBoard()
    return
  }
  const glide = screen === 'game' && animate && !isCalm() ? duration : 0
  const { busy } = refreshBoard(previous, undefined, glide, copy('restored'))
  lock(busy)
}

function undo() {
  if (screen !== 'game' || updatingRun || animationTimer !== undefined ||
      document.hidden) return
  const restoredRun = undoRun(run)
  if (restoredRun === run) return
  audio.unlock()
  audio.play('undo')
  void restore(restoredRun, true)
}

function restart() {
  if (screen !== 'game' || updatingRun || animationTimer !== undefined ||
      document.hidden) return
  activeDuration = 0
  if (activeSince !== undefined) activeSince = performance.now()
  audio.unlock()
  audio.play('undo')
  void restore(freshRun(level), true, 160)
}

function dismissDialog() {
  if (!updatingRun && !claimingHint) dialogDismissals[screen]?.()
}

function escape() {
  if (updatingRun || claimingHint) return
  if (screen === 'game') pause()
  else if (screen === 'hint') resume()
  else dismissDialog()
}

function isBackdrop(event: MouseEvent) {
  if (event.target !== dialog) return false
  const bounds = dialog.getBoundingClientRect()
  return event.clientX < bounds.left || event.clientX >= bounds.right ||
    event.clientY < bounds.top || event.clientY >= bounds.bottom
}

let pressedBackdrop = false
dialog.addEventListener('pointerdown', (event) => {
  pressedBackdrop = isBackdrop(event)
})
dialog.addEventListener('pointercancel', () => {
  pressedBackdrop = false
})
dialog.addEventListener('click', (event) => {
  if (pressedBackdrop && isBackdrop(event)) dismissDialog()
  pressedBackdrop = false
})

dialog.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && event.repeat) event.preventDefault()
})

dialog.addEventListener('cancel', (event) => {
  event.preventDefault()
  escape()
})

game.addEventListener('keydown', (event) => {
  if (screen !== 'game' || event.ctrlKey || event.metaKey || event.altKey) return
  const key = event.key.toLowerCase()
  if (event.repeat) {
    if (key === 'enter' || key === ' ' || key === 'escape' || key === 'p' || key === 'z' || key === 'r') event.preventDefault()
    return
  }
  if (key === 'escape' || key === 'p' || key === 'z' || key === 'r') {
    event.preventDefault()
    if (key === 'escape') escape()
    // In full screen the browser takes Escape for itself.
    if (key === 'p') pause()
    if (key === 'z') undo()
    if (key === 'r') restart()
  }
})

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && screen === 'levels') {
    // The window that opens under the picker must not take this same key press as its own Escape.
    event.preventDefault()
    if (!event.repeat) escape()
  }
})
// Portals show the game in an iframe: a wheel turn, a swipe or a scrolling key must not scroll the page around it
// (Poki requirement). Lists that scroll inside a window, such as the level picker, keep scrolling.
function scrollsInside(target: EventTarget | null) {
  for (let node = target instanceof Element ? target : null; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return true
  }
  return false
}
for (const type of ['wheel', 'touchmove'] as const) {
  window.addEventListener(type, (event) => {
    if (event.cancelable && !scrollsInside(event.target)) event.preventDefault()
  }, { passive: false })
}
const scrollKeys = new Set([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown'])
window.addEventListener('keydown', (event) => {
  // A focused control keeps its own keys: Space presses a button, arrows move in a list.
  if (!scrollKeys.has(event.key) || event.defaultPrevented || scrollsInside(event.target)) return
  if (event.target instanceof Element && event.target.closest('button, select, input, [role="slider"]')) return
  event.preventDefault()
})
document.addEventListener('keydown', () => { keyboardInput = true }, true)
// The first click or key press is the gesture browsers require before sound; it also starts loading the audio files.
// It listens after the target's own handler, so a tap that leaves the title has already picked the gameplay loop.
for (const type of ['click', 'keydown'] as const) document.addEventListener(type, () => audio.unlock(true))
// Safari sends no click for a tap on a spot without a control, so there the end of the touch is the gesture.
document.addEventListener('touchend', (event) => {
  if (event.target instanceof Element && !event.target.closest('button:enabled, select, input')) audio.unlock(true)
})
document.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('button:not(.magnet, .act-undo, .act-restart), select, input')) audio.play('click')
})
document.addEventListener('pointerdown', () => { keyboardInput = false }, true)

// An input that only opens the pause, the hint or the title is not the start of playing.
function opensMenu(event: Event) {
  if (event instanceof KeyboardEvent && ['escape', 'p'].includes(event.key.toLowerCase())) return true
  const { target } = event
  return target instanceof Node && [hud.pauseButton, hud.homeButton, hud.hintButton].some((button) => button.contains(target))
}
for (const type of ['pointerdown', 'keydown'] as const) {
  document.addEventListener(type, (event) => {
    playerActed = true
    if (firstStartWaits && !opensMenu(event)) startGameplay()
  }, true)
}

document.addEventListener('visibilitychange', () => {
  updateAudio()
  if (document.hidden) board.cancelDockAfterglows()
  if (!document.hidden || screen !== 'game') return
  if (updatingRun) skipMoveAnimation = true
  stopGameplay()
  if (animationTimer !== undefined) {
    for (const animation of board.element.getAnimations({ subtree: true })) animation.cancel()
    refreshBoard()
    finishAnimation(false)
  }
  if (screen === 'game' && !pendingScreen) pause(true)
})

window.addEventListener('pagehide', () => {
  if (screen === 'ad') return
  exitLevel()
  if (screen === 'game') pause(true)
})

window.addEventListener('storage', (event) => {
  if (event.key !== progressKey) return
  const target = continueTarget()
  readSaved()
  updateHintButton()
  showLooks()
  if (claimingHint || updatingRun) return
  if (screen === 'menu' && continueTarget() !== target) renderDialog()
  if (screen === 'hint' || screen === 'shop' || screen === 'won') refreshDialog()
})

window.addEventListener('resize', layoutGame)
window.addEventListener('resize', updatePreview)

updateCopy()
renderDialog()
platform = await createPlatform()
if (platform.store && useSaveStore(platform.store)) {
  loaded = readProgress(levels)
  Object.assign(progress, loaded.progress)
  // Fields the portal's profile lacks must not keep the values read from localStorage.
  progress.run = loaded.progress.run
  progress.daily = loaded.progress.daily
  progress.firstVisit = loaded.progress.firstVisit
  progress.doubling = loaded.progress.doubling
  progress.reduceMotion = loaded.progress.reduceMotion
  progress.language = loaded.progress.language
  applyMotion()
  storageAvailable = loaded.available && canWriteProgress()
  language = progress.language ?? language
  run = progress.run ?? freshRun(levels[0])
  boardCampaign = progress.campaign
  level = levels[run.level - 1]
  board = newBoard()
  stage.replaceChildren(board.element)
  updateCopy()
}
showLooks()
platform.loadingStart()
platform.watchMuted?.((muted) => {
  platformMuted = muted
  updateAudio()
})
if (loaded.converted && storageAvailable) await save({})
if (loaded.fresh && storageAvailable) await save({ firstVisit: today() })
reportCompletion()
updateAudio()
refreshBoard()
if (loaded.fresh && storageAvailable) {
  // A new player has nothing to choose from: the first level opens at once, and the loading screen stays until it is ready.
  // Without a place to save, the title comes first, because it is where the notice about it is.
  await enter(1)
} else {
  screen = 'menu'
  if (!offerDaily()) renderDialog()
}
