import { GameAudio } from './game/audio.ts'
import { dailyOffer, dailyRewards, localDate } from './game/daily.ts'
import { isGateOpen, parcels, positionKey, pull, stars } from './game/logic/game.ts'
import type { DistanceTable, Level, Magnet, State } from './game/logic/game.ts'
import { createBoard } from './game/render/board.ts'
import type { Copy, TutorialFeature, TutorialLane } from './game/render/board.ts'
import { freshRun, grantBonus, isOutOfMoves, moveRun, movesLeft, requestBonus, undoRun } from './game/run.ts'
import type { SavedRun } from './game/run.ts'
import {
  applyProgressChange, canWriteProgress, chestCoins, chestInterval, hintPrice, progressKey, readProgress, unlockedLevel, useSaveStore,
  writePreference, writeProgress,
} from './game/storage.ts'
import type { ProgressChange } from './game/storage.ts'
import { browserLanguage, translate } from './i18n/index.ts'
import type { MessageKey } from './i18n/index.ts'
import { legacyLevelIds, levels, loadDistances } from './levels/index.ts'
import { createPlatform } from './platform/index.ts'
import type { AdKind, AdOutcome, Platform } from './platform/contract.ts'
import { actionButton, dialogContent, labeledControl, languageSelect, lockIcon, starRating } from './ui/dialog.ts'
import { icon, iconButton, labeledIconButton } from './ui/icons.ts'
import { gameLayout, panelRect, sceneRect } from './ui/scene.ts'
import { createTitleScreen } from './ui/title.ts'
import './styles/tokens.css'
import './styles/game.css'

type Screen = 'loading' | 'menu' | 'game' | 'pause' | 'settings' | 'levels' | 'blocked' | 'outOfMoves' | 'won' | 'hint' | 'ad' |
  'levelLoading' | 'loadFailed' | 'leave' | 'newGame' | 'daily'
type LevelPickerSource = Extract<Screen, 'menu' | 'pause' | 'blocked' | 'won' | 'loadFailed'>

const dialogDismissals: Partial<Record<Screen, () => void>> = {
  pause: resume,
  settings: back,
  levels: back,
  won: openMenu,
  hint: resume,
  leave: stay,
  newGame: cancelNewGame,
}
const menuScreens: readonly Screen[] = ['pause', 'settings', 'levels', 'won']
// Desktop Chrome has vibrate() without a motor, so the switch appears only on touch devices that offer the call.
const canVibrate = typeof navigator.vibrate === 'function' && matchMedia('(any-pointer: coarse)').matches

const app = document.querySelector<HTMLElement>('#app')
if (!app) throw new Error('Missing game mount')

let loaded = readProgress(levels, legacyLevelIds)
const progress = loaded.progress
let storageAvailable = loaded.available && canWriteProgress()
let language = progress.language ?? browserLanguage(navigator.languages, navigator.language)
const copy: Copy = (key, values) => translate(language, key, values)
const audio = new GameAudio(import.meta.env.BASE_URL)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const maximum = levels.length
let run = progress.run ?? freshRun(levels[0])
let level = levels[run.level - 1]
let distances: DistanceTable | undefined
let failedEntry: { id: number; reset: boolean } | undefined
let screen: Screen = 'loading'
let onTitle = true
// Settings can also open over the board; the level picker always opens over the title or another window.
let returnTo: LevelPickerSource | 'game' = 'menu'
let leaveFrom: Screen = 'game'
let returnAction: MessageKey = 'levels'
let dialogReturnFocus: HTMLElement | undefined
let animationTimer: number | undefined
let pendingScreen: 'won' | 'blocked' | 'outOfMoves' | undefined
let tutorialTimer: number | undefined
let tutorialClear: number | undefined
let platform: Platform
let platformMuted = false
let updatingRun = false
let skipMoveAnimation = false
let levelEntered = false
let portalLoadingStopped = false
let levelAnnounced = false
let activeSince: number | undefined
let activeDuration = 0
let campaignJustCompleted = false
let chestJustOpened = false
let celebrate = false
const usedHints = new Set<number>()
const requestedVideos = new Set<number>()
let videoUnavailable = false
let dailyAdFailed = false
// The day the reward window shows; claiming pays that day even when midnight passes while the window is open.
let dailyShownFor = ''
let bonusAnnouncementPending = false
let claimingHint = false
let hintMagnet: Magnet | undefined
let hintRemaining = 0
let hintSince: number | undefined
let hintTimer: number | undefined
// Focus moved by the game shows its ring only after keyboard input, so a click does not outshine the board.
let keyboardInput = false

const game = document.createElement('section')
game.className = 'game'
game.hidden = true
game.innerHTML = `<header class="game-header"><div class="brand"></div><div class="level-label"></div></header>
  <div class="stage"></div>
  <div class="controls">
    <p class="objective"></p>
    <div class="move-count"><div class="moves"></div><div class="moves-left"></div></div>
    <div class="remaining"></div>
    <div class="game-actions"></div>
    <div class="sr-only" role="status" aria-atomic="true"></div>
  </div>
  <div class="game-toolbar"></div>`
const stage = game.querySelector<HTMLElement>('.stage')!
const header = game.querySelector<HTMLElement>('.game-header')!
const controls = game.querySelector<HTMLElement>('.controls')!
const brand = game.querySelector<HTMLElement>('.brand')!
const levelLabel = game.querySelector<HTMLElement>('.level-label')!
const objective = game.querySelector<HTMLElement>('.objective')!
const moves = game.querySelector<HTMLElement>('.moves')!
const movesLeftLabel = game.querySelector<HTMLElement>('.moves-left')!
const remaining = game.querySelector<HTMLElement>('.remaining')!
const actions = game.querySelector<HTMLElement>('.game-actions')!
const toolbar = game.querySelector<HTMLElement>('.game-toolbar')!
const status = game.querySelector<HTMLElement>('[role="status"]')!
const dialog = document.createElement('dialog')
dialog.className = 'game-dialog'
dialog.setAttribute('aria-labelledby', 'dialog-title')
const undoButton = labeledIconButton('undo', copy('undo'), undo)
const restartButton = labeledIconButton('restart', copy('restart'), restart)
const hintButton = labeledIconButton('hint', copy('hint'), openHint)
hintButton.classList.add('game-hint')
actions.append(undoButton, restartButton, hintButton)
const homeButton = iconButton('home', copy('home'), requestHome)
const soundButton = iconButton(progress.sound ? 'soundOn' : 'soundOff', copy('sound'), toggleSound)
const titleSoundButton = iconButton(progress.sound ? 'soundOn' : 'soundOff', copy('sound'), toggleSound)
titleSoundButton.classList.add('title-sound')
const settingsButton = iconButton('settings', copy('settings'), () => openSettings('game'))
const pauseButton = iconButton('pause', copy('pause'), () => pause())
toolbar.append(homeButton, soundButton, settingsButton, pauseButton)
const title = createTitleScreen()
const titleCard = title.element.querySelector<HTMLElement>('.title-card')!
title.element.append(titleSoundButton)
const backdrop = document.createElement('div')
backdrop.className = 'backdrop'
const scenery = document.createElement('div')
scenery.className = 'scenery'
for (const layer of [backdrop, scenery]) layer.setAttribute('aria-hidden', 'true')
app.append(backdrop, scenery, title.element, game, dialog)
let board = createBoard(level, activate)
stage.append(board.element)

async function save(change: ProgressChange) {
  if (change.run) progress.run = change.run
  const updated = storageAvailable
    ? await writeProgress(levels, legacyLevelIds, progress, change)
    : { ...applyProgressChange(progress, change), available: false }
  storageAvailable = updated.available
  progress.results = updated.progress.results
  progress.hints = updated.progress.hints
  progress.streak = updated.progress.streak
  progress.coins = updated.progress.coins
  progress.chestsOpened = updated.progress.chestsOpened
  progress.daily = updated.progress.daily
  progress.firstVisit = updated.progress.firstVisit
  updateHintButton()
  return updated
}

function place(element: HTMLElement, { x, y, width }: { x: number; y: number; width: number }) {
  element.style.left = `${x}px`
  element.style.top = `${y}px`
  element.style.width = `${width}px`
}

function layoutScene() {
  const { innerWidth: width, innerHeight: height } = window
  const scene = sceneRect(width, height)
  document.documentElement.dataset.scene = scene.kind
  document.documentElement.style.setProperty('--scene-x', `${scene.x}px`)
  document.documentElement.style.setProperty('--scene-width', `${scene.width}px`)
  document.documentElement.style.setProperty('--scene-y', `${scene.y}px`)
  document.documentElement.style.setProperty('--scene-height', `${scene.height}px`)
  // The title card sits on the middle of the artwork's panel, which on portrait artwork is above the window's middle,
  // but moves only as far as the room around it allows, so the title never scrolls.
  const panel = panelRect(width, height)
  // The side padding is the title screen's own margin; the top and bottom ones also carry the shift.
  const margin = parseFloat(getComputedStyle(title.element).paddingLeft)
  const room = Math.max(0, (height - titleCard.offsetHeight) / 2 - margin)
  const offset = Math.min(Math.max(panel.y + panel.height / 2 - height / 2, -room), room)
  document.documentElement.style.setProperty('--title-shift', `${2 * offset}px`)
  if (game.hidden) return
  // The column width changes how the controls wrap, so the second pass measures them at their final width.
  for (let pass = 0; pass < 2; pass++) {
    toolbar.dataset.orientation = 'row'
    const bar = { width: toolbar.offsetWidth, height: toolbar.offsetHeight }
    const layout = gameLayout(width, height, level.width + 2, level.height + 2, header.offsetHeight, controls.offsetHeight, bar)
    place(header, layout.header)
    place(controls, layout.controls)
    place(stage, layout.board)
    toolbar.dataset.orientation = layout.toolbar.vertical ? 'column' : 'row'
    toolbar.style.left = `${layout.toolbar.x}px`
    toolbar.style.top = `${layout.toolbar.y}px`
    stage.style.setProperty('--cell', `${layout.cell}px`)
  }
}

// Portals ask for silence during ads and in hidden tabs; their own mute switch silences the game as well.
function updateAudio() {
  audio.update(progress.sound, progress.music, !platformMuted && !document.hidden && screen !== 'ad')
  const audible = progress.sound || progress.music
  for (const button of [soundButton, titleSoundButton]) {
    button.querySelector('.icon')?.replaceWith(icon(audible ? 'soundOn' : 'soundOff'))
    button.setAttribute('aria-pressed', String(audible))
  }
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

// The bar's speaker is a quick mute for both: off while anything plays, otherwise music and sounds come back together.
function toggleSound() {
  if (screen !== 'game' && screen !== 'menu') return
  const enabled = !(progress.sound || progress.music)
  setSound(enabled)
  setMusic(enabled)
}

// A short buzz backs up the sound on phones that can vibrate; reduced motion keeps the device still too.
function vibrate(pattern: number | number[]) {
  if (canVibrate && progress.vibration && !reducedMotion.matches) navigator.vibrate(pattern)
}

function eventContext() {
  return { level: level.id, moves: run.history.length }
}

function stopGameplay() {
  if (activeSince === undefined) return
  activeDuration += performance.now() - activeSince
  activeSince = undefined
  suspendHint()
  platform.gameplayStop()
}

function startGameplay() {
  if (activeSince !== undefined || document.hidden || screen !== 'game') return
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

function canUseFreeHint() {
  return level.id >= 4 && !usedHints.has(level.id) && progress.hints > 0
}

function canWatchVideo() {
  return level.id >= 6 && !usedHints.has(level.id) && !requestedVideos.has(level.id) &&
    platform.supportsAd('rewarded')
}

function canBuyHint() {
  return level.id >= 4 && !usedHints.has(level.id) && progress.coins >= hintPrice
}

function updateHintButton() {
  hintButton.hidden = level.id < 4 || screen === 'loading'
  hintButton.disabled = hintButton.hidden || (!canUseFreeHint() && !canWatchVideo() && !canBuyHint())
}

function clearHint() {
  window.clearTimeout(hintTimer)
  hintTimer = undefined
  hintSince = undefined
  hintRemaining = 0
  hintMagnet = undefined
  board.highlightHint()
}

function suspendHint() {
  if (hintSince === undefined) return
  window.clearTimeout(hintTimer)
  hintTimer = undefined
  hintRemaining -= performance.now() - hintSince
  hintSince = undefined
  board.highlightHint()
}

function showHint() {
  if (!hintMagnet) return
  if (hintRemaining <= 0) {
    clearHint()
    return
  }
  hintSince = performance.now()
  const magnet = board.highlightHint(hintMagnet, copy('hintedMagnet'))
  if (magnet) status.textContent = copy('hintSuggestion', { magnet })
  hintTimer = window.setTimeout(clearHint, hintRemaining)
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
  if (screen !== 'game' || updatingRun || animationTimer !== undefined || document.hidden ||
      (!canUseFreeHint() && !canWatchVideo() && !canBuyHint())) return
  dialogReturnFocus = hintButton
  stopGameplay()
  cancelTutorial()
  videoUnavailable = false
  screen = 'hint'
  renderDialog()
}

function rewardHint(magnet: Magnet, source: 'free' | 'rewarded' | 'coins') {
  usedHints.add(level.id)
  hintMagnet = magnet
  hintRemaining = 3000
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
  const { spent } = await save({ spendHint: true })
  claimingHint = false
  if (spent) rewardHint(magnet, 'free')
  else renderDialog()
}

async function buyHint() {
  if (screen !== 'hint' || claimingHint || document.hidden || !canBuyHint()) return
  const magnet = findHint()
  if (!magnet) return
  claimingHint = true
  const { bought } = await save({ buyHint: true })
  claimingHint = false
  if (bought) rewardHint(magnet, 'coins')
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
}

function flyCoins(source: DOMRect | undefined) {
  const counter = title.element.querySelector<HTMLElement>('.title-coins dd')
  if (!counter) return
  const pulse = () => counter.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' })
  if (reducedMotion.matches) return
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

async function watchVideo() {
  if (screen !== 'hint' || claimingHint || document.hidden || !canWatchVideo()) return
  const magnet = findHint()
  if (!magnet) return
  requestedVideos.add(level.id)
  const outcome = await playAd('rewarded')
  if (outcome === 'completed') {
    rewardHint(magnet, 'rewarded')
  } else {
    videoUnavailable = true
    screen = 'hint'
    updateAudio()
    updateHintButton()
    renderDialog()
  }
}

function canWatchBonus() {
  return !run.bonusRequested && platform.supportsAd('rewarded')
}

async function watchBonus() {
  if (screen !== 'outOfMoves' || document.hidden || !canWatchBonus()) return
  updatingRun = true
  run = requestBonus(run)
  await save({ run })
  updatingRun = false
  const outcome = await playAd('rewarded')
  if (outcome !== 'completed') {
    videoUnavailable = true
    screen = 'outOfMoves'
    updateAudio()
    renderDialog()
    return
  }
  updatingRun = true
  run = grantBonus(run)
  await save({ run })
  updatingRun = false
  dialogReturnFocus = undefined
  // The status region is outside the accessibility tree while a modal dialog is open, so announce on return to play.
  bonusAnnouncementPending = true
  if (document.hidden) {
    screen = 'pause'
    updateAudio()
    renderDialog()
    refreshBoard()
  } else {
    resume()
  }
}

async function playAd(placement: AdKind) {
  screen = 'ad'
  updateAudio()
  renderDialog()
  platform.record({ type: 'ad_request', placement, ...eventContext() })
  let outcome: AdOutcome
  try {
    outcome = await platform.requestAd(placement)
  } catch {
    outcome = 'error'
  }
  platform.record({ type: 'ad_outcome', placement, outcome, ...eventContext() })
  return outcome
}

async function nextLevel() {
  if (screen !== 'won' || document.hidden) return
  const next = level.id + 1
  if (platform.supportsAd('interstitial')) await playAd('interstitial')
  await enter(next, true)
}

function updateCopy() {
  document.documentElement.lang = language
  document.title = copy('title')
  brand.textContent = copy('title')
  levelLabel.textContent = copy('level', { count: level.id })
  objective.textContent = copy('objective')
  // The rule is a reminder for the first boards only; later boards keep the panel to the numbers and actions.
  objective.hidden = level.id > 5
  for (const [button, key] of [[undoButton, 'undo'], [restartButton, 'restart'], [hintButton, 'hint']] as const) {
    button.querySelector('.icon-action-label')!.textContent = copy(key)
  }
  for (const [button, key] of [[homeButton, 'home'], [soundButton, 'sound'], [titleSoundButton, 'sound'], [settingsButton, 'settings'], [pauseButton, 'pause']] as const) {
    button.setAttribute('aria-label', copy(key))
    button.title = copy(key)
  }
}

function refreshBoard(previous?: State, magnet?: Magnet, duration?: number, announcement = '') {
  const count = parcels.filter((parcel) => run.positions[parcel] >= 0).length
  const left = movesLeft(level, run)
  moves.textContent = copy('moves', { count: run.history.length })
  movesLeftLabel.textContent = copy('movesLeftShort', { count: left })
  movesLeftLabel.toggleAttribute('data-low', left <= 2)
  remaining.textContent = copy('remaining', { count })
  undoButton.disabled = run.history.length === 0
  updateHintButton()
  board.show(run.positions, previous, magnet, duration)
  const positions = board.describe(copy, run.positions)
  status.textContent = [announcement, remaining.textContent, copy('movesLeft', { count: left }), positions].filter(Boolean).join(' ')
}

function cancelTutorial() {
  window.clearTimeout(tutorialTimer)
  window.clearTimeout(tutorialClear)
  board.tutorial([], 'none')
}

function tutorial(initial: boolean) {
  cancelTutorial()
  const show = (ids: string[], lane: TutorialLane, duration: number, match = false, features: TutorialFeature[] = []) => {
    board.tutorial(ids, lane, match, features)
    if (duration) tutorialClear = window.setTimeout(() => board.tutorial([], 'none'), duration)
  }
  const short = reducedMotion.matches ? 120 : 0
  if (level.id === 1) show(['W1A'], run.history.length === 0 ? 'full' : 'dock-edge', short)
  if (level.id === 2) {
    if (run.history.length === 0 && initial) {
      tutorialTimer = window.setTimeout(() => show(['W1'], 'none', short || 600), 1500)
    } else if (run.history.length === 1) {
      show(['S1A'], 'none', short || 600)
    }
  }
  if (level.id === 3 && run.history.length === 0 && initial) show(['N3A', 'E3B'], 'none', short || 600, true)
  if (run.history.length === 0 && initial) {
    const introduction = short || 1500
    if (level.id === 41) show([], 'none', introduction, false, ['crate'])
    if (level.id === 53) show([], 'none', introduction, false, ['toggle'])
    if (level.id === 65) show([], 'none', introduction, false, ['switch', 'gate'])
  }
}

function renderTitle(focus: boolean) {
  const results = Object.values(progress.results)
  const earnedStars = results.reduce((sum, result) => sum + result.stars, 0)
  const notice = screen === 'loading' ? copy('loading') : storageAvailable ? '' : copy('progressUnavailable')
  const buttons = title.render(copy, results.length, maximum, earnedStars, progress.streak, progress.coins, notice)
  titleSoundButton.hidden = screen === 'loading'
  if (screen === 'loading') return
  const add = (key: MessageKey, handler: () => void, primary = false) => {
    const button = actionButton(copy(key), () => {
      if (!updatingRun && !claimingHint) handler()
    }, primary)
    button.dataset.action = key
    buttons.append(button)
    return button
  }
  const started = Boolean(progress.run) || results.length > 0
  const play = add(started ? 'continue' : 'play', continueGame, true)
  if (started) add('newGame', requestNewGame)
  add('levels', () => openLevels('menu'))
  add('settings', () => openSettings('menu'))
  if (focus) play.focus()
}

function renderDialog(focus = true) {
  title.element.hidden = !onTitle
  game.hidden = onTitle
  audio.setTrack(onTitle && screen !== 'levelLoading' ? 'menu' : 'gameplay')
  layoutScene()
  if (screen === 'game' || screen === 'menu' || screen === 'loading') {
    if (dialog.open) dialog.close()
    if (onTitle) renderTitle(focus)
    return
  }
  if (onTitle) renderTitle(false)
  const results = Object.values(progress.results)
  const earnedStars = results.reduce((sum, result) => sum + result.stars, 0)
  const final = results.length === maximum && (level.id === maximum || campaignJustCompleted)
  const screenTitle: Record<Exclude<Screen, 'game' | 'menu' | 'loading'>, MessageKey> = {
    pause: 'pause', settings: 'settings', levels: 'levels', blocked: 'routeBlocked', outOfMoves: 'outOfMoves',
    won: final ? 'gameWon' : 'levelWon', hint: 'hint', ad: 'adWaiting',
    levelLoading: 'levelLoading', loadFailed: 'levelLoadFailed', leave: 'leaveLevel', newGame: 'newGameTitle', daily: 'dailyReward',
  }
  dialog.dataset.screen = screen
  const dismissible = dialogDismissals[screen] !== undefined
  const { details, actions: buttons } = dialogContent(dialog, copy, screenTitle[screen], { count: level.id }, {
    dismiss: dismissible ? dismissDialog : undefined,
    // The arrow names the step back when another window waits underneath; over the board or the title the cross is enough.
    back: (screen === 'settings' || screen === 'levels') && returnTo !== 'menu' && returnTo !== 'game' ? back : undefined,
  })
  const add = (key: MessageKey, handler: () => void, primary = false) => {
    const button = actionButton(copy(key), () => {
      if (!updatingRun && !claimingHint) handler()
    }, primary)
    button.dataset.action = key
    buttons.append(button)
    return button
  }

  if (screen === 'hint') {
    if (videoUnavailable) {
      const notice = document.createElement('p')
      notice.setAttribute('role', 'alert')
      notice.textContent = copy('videoUnavailable')
      details.append(notice)
    }
    if (canUseFreeHint()) {
      const stock = document.createElement('p')
      stock.textContent = copy('hintStock', { count: progress.hints })
      details.append(stock)
      add('useHint', useFreeHint, true)
    }
    const wallet = document.createElement('p')
    wallet.className = 'hint-wallet'
    wallet.textContent = copy('coinBalance', { count: progress.coins })
    details.append(wallet)
    const purchase = add('buyHint', () => void buyHint(), !canUseFreeHint() && canBuyHint())
    purchase.textContent = copy('buyHint', { count: hintPrice })
    purchase.disabled = !canBuyHint()
    if (canWatchVideo()) {
      const video = add('watchAd', watchVideo)
      const icon = document.createElement('span')
      icon.setAttribute('aria-hidden', 'true')
      icon.className = 'video-icon'
      video.prepend(icon)
    }
    add('resume', resume)
  }

  if (screen === 'daily') {
    const offer = dailyOffer(progress.daily, dailyShownFor)
    const row = document.createElement('ol')
    row.className = 'daily-row'
    dailyRewards.forEach((coins, index) => {
      const day = index + 1
      const tile = document.createElement('li')
      tile.className = 'daily-day'
      const chest = day === dailyRewards.length
      const state = day < offer.day ? 'claimed' : day === offer.day ? 'today' : 'upcoming'
      tile.dataset.state = state
      if (state === 'today') tile.setAttribute('aria-current', 'date')
      tile.setAttribute('aria-label', copy(state === 'claimed' ? 'dailyDayClaimed' : chest ? 'dailyChestDay' : 'dailyDay', { count: day, coins }))
      const label = document.createElement('span')
      label.className = 'daily-label'
      label.textContent = copy('dailyDayShort', { count: day })
      const symbol = document.createElement('span')
      symbol.className = chest ? 'daily-chest' : 'daily-coin'
      const amount = document.createElement('span')
      amount.className = 'daily-amount'
      amount.textContent = String(coins)
      for (const part of [label, symbol, amount]) part.setAttribute('aria-hidden', 'true')
      tile.append(label, symbol, amount)
      if (state === 'claimed') {
        const check = document.createElement('span')
        check.className = 'daily-check'
        check.setAttribute('aria-hidden', 'true')
        check.textContent = '✓'
        tile.append(check)
      }
      row.append(tile)
    })
    details.append(row)
    if (dailyAdFailed) {
      const notice = document.createElement('p')
      notice.setAttribute('role', 'alert')
      notice.textContent = copy('videoUnavailable')
      details.append(notice)
    }
    add('claimDaily', () => void claimDaily(false), true)
    if (platform.supportsAd('rewarded') && !dailyAdFailed) {
      const video = add('doubleDaily', () => void doubleDaily())
      const icon = document.createElement('span')
      icon.setAttribute('aria-hidden', 'true')
      icon.className = 'video-icon'
      video.prepend(icon)
    }
  }

  if (screen === 'pause') {
    add('resume', resume, true)
    add('levels', () => openLevels('pause'))
    add('settings', () => openSettings('pause'))
  }

  if (screen === 'leave') {
    const detail = document.createElement('p')
    detail.textContent = copy('leaveDetail')
    details.append(detail)
    add('leave', () => void leaveLevel())
    add('stay', stay, true)
  }

  if (screen === 'newGame') {
    const detail = document.createElement('p')
    detail.textContent = copy('newGameDetail')
    details.append(detail)
    add('startOver', () => void startOver())
    add('cancel', cancelNewGame, true)
  }

  if (screen === 'settings') {
    const toggle = (checked: boolean, change: (checked: boolean) => void) => {
      const input = document.createElement('input')
      input.type = 'checkbox'
      input.className = 'switch'
      input.checked = checked
      input.addEventListener('change', () => change(input.checked))
      return input
    }
    const music = toggle(progress.music, setMusic)
    const sound = toggle(progress.sound, setSound)
    const select = languageSelect(language, copy, (selected) => {
      language = selected
      progress.language = selected
      if (storageAvailable) storageAvailable = writePreference('language', language)
      updateCopy()
      refreshBoard()
      renderDialog(false)
      dialog.querySelector('select')?.focus()
    })
    details.append(labeledControl(copy('music'), music), labeledControl(copy('sounds'), sound))
    if (canVibrate) {
      details.append(labeledControl(copy('vibration'), toggle(progress.vibration, (enabled) => {
        progress.vibration = enabled
        if (storageAvailable) storageAvailable = writePreference('vibration', enabled)
        vibrate(20)
      })))
    }
    details.append(labeledControl(copy('language'), select))
    add('close', back, true)
  }

  if (screen === 'levels') {
    const grid = document.createElement('div')
    grid.className = 'level-grid'
    const unlocked = unlockedLevel(progress, maximum)
    const upcoming = levels.find((candidate) => candidate.id <= unlocked && !progress.results[candidate.id])
    for (const candidate of levels) {
      const earned = progress.results[candidate.id]?.stars ?? 0
      const button = actionButton(String(candidate.id), () => enter(candidate.id))
      button.disabled = candidate.id > unlocked && !progress.results[candidate.id]
      button.dataset.level = String(candidate.id)
      button.setAttribute('aria-label', copy(button.disabled ? 'lockedLevel' : 'levelEntry', { count: candidate.id, stars: earned }))
      const score = button.disabled ? lockIcon() : starRating(earned, 3, copy('stars', { count: earned }))
      score.setAttribute('aria-hidden', 'true')
      button.append(score)
      if (candidate === upcoming) {
        button.classList.add('upcoming-level')
        button.setAttribute('aria-current', 'step')
      }
      grid.append(button)
    }
    details.append(grid)
  }

  if (screen === 'blocked') {
    add('undo', undo, true)
    add('restart', restart)
    add('levels', () => openLevels('blocked'))
  }

  if (screen === 'outOfMoves') {
    const detail = document.createElement('p')
    detail.textContent = copy('outOfMovesDetail', { count: run.history.length })
    details.append(detail)
    if (videoUnavailable) {
      const notice = document.createElement('p')
      notice.setAttribute('role', 'alert')
      notice.textContent = copy('videoUnavailable')
      details.append(notice)
    }
    add('undo', undo, true)
    add('restart', restart)
    if (canWatchBonus()) {
      const video = add('extraMoves', watchBonus)
      video.setAttribute('aria-label', copy('extraMovesLabel'))
      const icon = document.createElement('span')
      icon.setAttribute('aria-hidden', 'true')
      icon.className = 'video-icon'
      video.prepend(icon)
    }
  }

  if (screen === 'loadFailed') {
    const notice = document.createElement('p')
    notice.setAttribute('role', 'alert')
    notice.textContent = copy('levelLoadFailedDetail')
    details.append(notice)
    add('retry', retryEntry, true)
    add('levels', () => openLevels('loadFailed'))
  }

  dialog.toggleAttribute('data-celebrate', screen === 'won' && celebrate)
  if (screen === 'won') {
    const earned = final ? earnedStars : stars(level, run.history.length)
    const rating = starRating(earned, final ? maximum * 3 : 3, copy('stars', { count: earned }))
    rating.classList.add('result-stars')
    details.append(rating)
    const line = (text: string, className = '') => {
      const paragraph = document.createElement('p')
      paragraph.className = className
      paragraph.textContent = text
      details.append(paragraph)
      return paragraph
    }
    line(copy('moves', { count: run.history.length }))
    line(copy('streakResult', { count: progress.streak }), 'result-streak')
    if (chestJustOpened) {
      line(copy('chestOpened', { count: chestCoins }), 'result-chest')
    } else if (results.length < maximum) {
      line(copy('nextChest', { count: chestInterval - results.length % chestInterval }), 'result-next-chest')
    }
    if (celebrate && !reducedMotion.matches) dialog.append(confetti())
    const hasNext = !final && level.id < unlockedLevel(progress, maximum)
    if (hasNext) add('next', nextLevel, true)
    add('replay', () => enter(level.id, true), !hasNext)
    add('levels', () => openLevels('won'))
  }

  if (menuScreens.includes(screen)) add('menu', requestHome)

  celebrate = false
  // An empty container would keep the heading's bottom margin and pad the card below its last line.
  for (const container of [details, buttons]) if (!container.hasChildNodes()) container.remove()
  if (!dialog.open) dialog.showModal()
  const upcoming = dialog.querySelector<HTMLElement>('.upcoming-level')
  if (focus && upcoming) {
    // A long picker opens on the level to play next rather than on level 1.
    upcoming.scrollIntoView({ block: 'center' })
    upcoming.focus({ preventScroll: true, focusVisible: keyboardInput })
  } else if (focus) {
    const action = dialog.querySelector<HTMLElement>('.primary') ??
      dialog.querySelector<HTMLElement>('.level-grid button:enabled, .dialog-actions button')
    const target = action ?? dialog.querySelector('h1')
    if (target && !action) target.tabIndex = -1
    target?.focus()
  }
}

const confettiColors = ['var(--accent)', 'var(--amber)', 'var(--magenta)', '#fff']

function confetti() {
  const layer = document.createElement('div')
  layer.className = 'confetti'
  layer.setAttribute('aria-hidden', 'true')
  for (let index = 0; index < 48; index++) {
    const piece = document.createElement('span')
    piece.style.setProperty('--x', `${Math.random() * 100}vw`)
    piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 30}vw`)
    piece.style.setProperty('--spin', `${(Math.random() - 0.5) * 1440}deg`)
    piece.style.setProperty('--delay', `${Math.random() * 400}ms`)
    piece.style.setProperty('--fall', `${1400 + Math.random() * 1000}ms`)
    piece.style.setProperty('--color', confettiColors[index % confettiColors.length])
    layer.append(piece)
  }
  window.setTimeout(() => layer.remove(), 3000)
  return layer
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
  renderDialog()
}

function openSettings(from: 'menu' | 'pause' | 'game') {
  if (from === 'game') {
    if (screen !== 'game' || animationTimer !== undefined || updatingRun) return
    stopGameplay()
    dialogReturnFocus = settingsButton
    cancelTutorial()
  }
  returnTo = from
  returnAction = 'settings'
  screen = 'settings'
  renderDialog()
}

function back() {
  if (returnTo === 'game') {
    resume()
    return
  }
  const action = returnAction
  screen = returnTo
  renderDialog(false)
  const source = onTitle && screen === 'menu' ? title.element : dialog
  source.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)?.focus()
}

// Leaving a board that is in play asks first, because leaving throws its moves away; otherwise home is one step.
function requestHome() {
  if (updatingRun || claimingHint) return
  if (onTitle || run.won || run.history.length === 0) {
    openMenu()
    return
  }
  if (screen === 'game') {
    if (animationTimer !== undefined) return
    stopGameplay()
    dialogReturnFocus = homeButton
    cancelTutorial()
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
  dialog.querySelector<HTMLButtonElement>('[data-action="menu"]')?.focus()
}

async function leaveLevel() {
  if (screen !== 'leave' || updatingRun) return
  exitLevel()
  clearHint()
  updatingRun = true
  // Like Restart on a board in play, leaving it discards the attempt and ends the win streak.
  run = freshRun(level)
  await save({ run, breakStreak: true })
  updatingRun = false
  refreshBoard()
  openMenu()
}

function requestNewGame() {
  if (screen !== 'menu') return
  screen = 'newGame'
  renderDialog()
}

function cancelNewGame() {
  if (screen !== 'newGame') return
  screen = 'menu'
  renderDialog(false)
  title.element.querySelector<HTMLButtonElement>('[data-action="newGame"]')?.focus()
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
  if (document.hidden || claimingHint || (screen !== 'pause' && screen !== 'blocked' && screen !== 'outOfMoves' &&
      screen !== 'hint' && screen !== 'ad' && screen !== 'settings' && screen !== 'levels' && screen !== 'leave')) return
  screen = 'game'
  updateAudio()
  renderDialog()
  if (bonusAnnouncementPending) {
    bonusAnnouncementPending = false
    refreshBoard(undefined, undefined, undefined, copy('extraMoves'))
  }
  tutorial(true)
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
  cancelTutorial()
  screen = 'pause'
  renderDialog()
}

// A stalled request would otherwise leave the input-blocking loading dialog open with no way out.
const tableTimeoutMs = 10_000

function loadTable(entered: Level) {
  let timer: number | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error(`Level ${entered.id} table timed out`)), tableTimeoutMs)
  })
  // Once the race settles, a late table from this attempt resolves into nothing and cannot activate the board.
  return Promise.race([loadDistances(entered), timeout]).finally(() => window.clearTimeout(timer))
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
    screen = 'levelLoading'
    updateAudio()
    renderDialog()
  }, 200)
  let table: DistanceTable
  try {
    table = await loadTable(entered)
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
  if (!afterAd) exitLevel()
  cancelTutorial()
  clearHint()
  dialogReturnFocus = undefined
  bonusAnnouncementPending = false
  level = entered
  distances = table
  run = !reset && progress.run?.level === id && !progress.run.won ? progress.run : freshRun(level)
  const saved = save({ run })
  board.cancelDockAfterglows()
  board = createBoard(level, activate)
  stage.replaceChildren(board.element)
  updateCopy()
  refreshBoard()
  await saved
  levelEntered = true
  levelAnnounced = false
  activeDuration = 0
  campaignJustCompleted = false
  chestJustOpened = false
  updatingRun = false
  onTitle = false
  if (table[positionKey(run.positions)] === undefined) screen = 'blocked'
  else if (isOutOfMoves(level, run)) screen = 'outOfMoves'
  else screen = document.hidden ? 'pause' : 'game'
  videoUnavailable = false
  updateAudio()
  renderDialog()
  // Portals treat loading as finished only once a playable board is on screen, not at the menu.
  if (!portalLoadingStopped) {
    portalLoadingStopped = true
    platform.loadingStop()
  }
  if (screen === 'game') {
    tutorial(true)
    startGameplay()
    board.focus(keyboardInput)
  }
}

function retryEntry() {
  if (screen === 'loadFailed' && failedEntry) void enter(failedEntry.id, failedEntry.reset)
}

function continueGame() {
  if (progress.run && !progress.run.won) {
    enter(progress.run.level)
    return
  }
  const first = levels.find((candidate) => !progress.results[candidate.id])
  if (first) enter(first.id)
  else openLevels('menu', 'continue')
}

function finishAnimation(playWin = true) {
  window.clearTimeout(animationTimer)
  animationTimer = undefined
  if (!pendingScreen || updatingRun) return
  const result = pendingScreen
  pendingScreen = undefined
  screen = result
  if (result === 'won' && playWin) {
    celebrate = true
    audio.play('win')
    // One soft click per star as it drops into the result, in step with the star animation.
    const earned = stars(level, run.history.length)
    for (let index = 0; index < earned; index++) audio.play('star', 0.4 + index * 0.26)
    vibrate([15, 60, 15])
    if (chestJustOpened) audio.play('chest', 0.7)
  }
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
  const movementTime = reducedMotion.matches ? 0 : blocked ? 100 : 200
  if (blocked) {
    board.pulse(magnet, true, movementTime || 120, mismatch, reducedMotion.matches)
    audio.play('blocked')
    vibrate([8, 40, 8])
    refreshBoard(undefined, undefined, undefined, copy('noMove'))
    lock(movementTime)
    return
  }
  updatingRun = true
  skipMoveAnimation = false
  clearHint()
  if (level.id === 2 && run.history.length === 0) cancelTutorial()
  const delivered = parcels.filter((parcel) => positions[parcel] < 0 && previous[parcel] >= 0).length
  const moved = parcels.filter((parcel) => positions[parcel] >= 0 && positions[parcel] !== previous[parcel]).length
  run = movedRun
  const result = run.won ? { level: level.id, moves: run.history.length, stars: stars(level, run.history.length) } : undefined
  if (result) {
    pendingScreen = 'won'
    stopGameplay()
    cancelTutorial()
  } else if (distances?.[positionKey(positions)] === undefined) {
    pendingScreen = 'blocked'
    stopGameplay()
    cancelTutorial()
  } else if (isOutOfMoves(level, run)) {
    pendingScreen = 'outOfMoves'
    videoUnavailable = false
    stopGameplay()
    cancelTutorial()
  }
  const lost = pendingScreen === 'blocked' || pendingScreen === 'outOfMoves'
  const { firstCompletion, chest } = await save({ run, result, breakStreak: lost })
  updatingRun = false

  if (result) {
    chestJustOpened = chest
    campaignJustCompleted = firstCompletion && Object.keys(progress.results).length === maximum
    platform.record({ type: 'level_win', durationMs: Math.round(activeDuration), ...eventContext() })
    if (firstCompletion) reportCompletion()
  } else if (pendingScreen === 'blocked') {
    platform.record({ type: 'level_blocked', ...eventContext() })
  } else if (screen === 'game' && !pendingScreen) {
    if (level.id === 1 || level.id === 2) tutorial(false)
    else cancelTutorial()
  }

  const animate = screen === 'game' && !document.hidden && !skipMoveAnimation
  if (animate) {
    board.pulse(magnet, false, movementTime || 120, mismatch, reducedMotion.matches)
    audio.play(delivered ? 'delivery' : 'move')
    if (positions.polarity !== previous.polarity) audio.play('toggle')
    // A plain move stays still; only a delivery gives a short buzz.
    if (delivered) vibrate(15)
  }
  const gateOpen = isGateOpen(level, positions)
  const announcement = [
    moved ? copy('moved', { count: moved }) : '',
    delivered ? copy('delivered', { count: delivered }) : '',
    positions.crate !== previous.crate ? copy('crateMoved') : '',
    gateOpen === isGateOpen(level, previous) ? '' : copy(gateOpen ? 'gateOpened' : 'gateClosed'),
  ].filter(Boolean).join(' ')
  refreshBoard(previous, magnet, animate ? movementTime : 0, announcement)
  if (animate) lock(movementTime)
  else finishAnimation(false)
}

async function restore(restoredRun: SavedRun, animate: boolean, breakStreak = false) {
  updatingRun = true
  clearHint()
  const previous = run.positions
  run = restoredRun
  await save({ run, breakStreak })
  updatingRun = false
  if (screen === 'blocked' || screen === 'outOfMoves') {
    dialogReturnFocus = undefined
    if (document.hidden) {
      screen = 'pause'
      renderDialog()
    } else {
      resume()
    }
  }
  const duration = screen === 'game' && animate && !reducedMotion.matches ? 120 : 0
  refreshBoard(previous, undefined, duration, copy('restored'))
  if (screen === 'game') tutorial(true)
  lock(duration)
}

function undo() {
  if ((screen !== 'game' && screen !== 'blocked' && screen !== 'outOfMoves') || updatingRun || animationTimer !== undefined ||
      document.hidden) return
  const restoredRun = undoRun(run)
  if (restoredRun === run) return
  audio.unlock()
  audio.play('undo')
  void restore(restoredRun, true)
}

function restart() {
  if ((screen !== 'game' && screen !== 'blocked' && screen !== 'outOfMoves') || updatingRun || animationTimer !== undefined ||
      document.hidden) return
  activeDuration = 0
  if (activeSince !== undefined) activeSince = performance.now()
  // Starting over a board that is already in play ends the win streak, like losing it.
  void restore(freshRun(level), false, run.history.length > 0)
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
    if (key === 'enter' || key === ' ' || key === 'escape' || key === 'z' || key === 'r') event.preventDefault()
    return
  }
  if (key === 'escape' || key === 'z' || key === 'r') {
    event.preventDefault()
    if (key === 'escape') escape()
    if (key === 'z') undo()
    if (key === 'r') restart()
  }
})

document.addEventListener('keydown', () => { keyboardInput = true }, true)
// The first click or key press is the gesture browsers require before sound; it also starts loading the audio files.
// It listens after the target's own handler, so a tap that leaves the title has already picked the gameplay loop.
for (const type of ['click', 'keydown'] as const) document.addEventListener(type, () => audio.unlock())
document.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('button:not(.magnet), select, input')) audio.play('click')
})
document.addEventListener('pointerdown', () => { keyboardInput = false }, true)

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
  if (event.key !== progressKey || !storageAvailable) return
  const latest = readProgress(levels, legacyLevelIds)
  if (!latest.available) return
  progress.hints = latest.progress.hints
  progress.results = latest.progress.results
  progress.streak = latest.progress.streak
  progress.coins = latest.progress.coins
  progress.chestsOpened = latest.progress.chestsOpened
  progress.daily = latest.progress.daily
  progress.firstVisit = latest.progress.firstVisit
  updateHintButton()
  if (screen === 'hint' && !claimingHint) renderDialog()
})

window.addEventListener('resize', layoutScene)
const sceneObserver = new ResizeObserver(layoutScene)
sceneObserver.observe(controls)
sceneObserver.observe(titleCard)

updateCopy()
renderDialog()
platform = await createPlatform()
if (platform.store && useSaveStore(platform.store)) {
  loaded = readProgress(levels, legacyLevelIds)
  Object.assign(progress, loaded.progress)
  // Fields the portal's profile lacks must not keep the values read from localStorage.
  progress.run = loaded.progress.run
  progress.daily = loaded.progress.daily
  progress.firstVisit = loaded.progress.firstVisit
  progress.language = loaded.progress.language
  storageAvailable = loaded.available && canWriteProgress()
  language = progress.language ?? language
  run = progress.run ?? freshRun(levels[0])
  level = levels[run.level - 1]
  board = createBoard(level, activate)
  stage.replaceChildren(board.element)
  updateCopy()
}
platform.loadingStart()
platform.watchMuted?.((muted) => {
  platformMuted = muted
  updateAudio()
})
if (loaded.converted && storageAvailable) await save({})
if (loaded.fresh && storageAvailable) await save({ firstVisit: today() })
reportCompletion()
screen = 'menu'
updateAudio()
refreshBoard()
if (!offerDaily()) renderDialog()
