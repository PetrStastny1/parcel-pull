import { pull } from '../../game/logic/game.ts'
import type { Level } from '../../game/logic/game.ts'
import { createBoard } from '../../game/render/board.ts'
import type { BoardLook, Copy } from '../../game/render/board.ts'
import { parseBoard } from '../../levels/boards.ts'
import { actionButton, pill } from '../dialog.ts'
import { icon } from '../icons.ts'
import type { IconName } from '../icons.ts'
import { glassLook } from '../images.ts'
import { lookName, shopPicture } from '../looks.ts'

// The small board of the title: one parcel rides into its dock, again and again.
// The title shows a board of 5 × 3 on a wide screen and one of 3 × 3 on a portrait screen.
const wideLevel: Level = { ...parseBoard(0, ['..B..', '...C.', '.A.X#'], ['N2A', 'E1B', 'W2C', 'N5', 'S4']), minimum: 1 }
const squareLevel: Level = { ...parseBoard(0, ['B..', '..C', '.A#'], ['N2A', 'E1B', 'W2C', 'S3']), minimum: 1 }
const previewLoop = 4800
const previewSpan = { columns: 1.64, rows: 1.98, largest: 190 }

export type TitleState = {
  loading: boolean
  // Something to go on with: a saved run or a finished level.
  started: boolean
  // The level the main button opens; none once the whole campaign is done.
  nextLevel: number | undefined
  stars: number
  starTotal: number
  streak: number
  coins: number
  // Levels until the next chest; none once the whole campaign is done.
  levelsToChest: number | undefined
  // The look the coins are saved up for; none once every look is owned.
  nextLook: { id: string; price: number } | undefined
  notice: string
}

export type TitleActions = { play: () => void; levels: () => void; settings: () => void; shop: () => void }

function labeled(element: HTMLElement, label: string) {
  element.setAttribute('role', 'group')
  element.setAttribute('aria-label', label)
  return element
}

function small(text: string) {
  const element = document.createElement('small')
  element.textContent = text
  return element
}

function pills(copy: Copy, state: TitleState) {
  const stars = pill(String(state.stars), 'star')
  stars.append(small(copy('ofTotal', { total: state.starTotal })))
  labeled(stars, `${copy('earnedStars')}: ${state.stars} ${copy('ofTotal', { total: state.starTotal })}`)
  const streak = pill(String(state.streak), 'streak')
  streak.classList.add('streak-pill')
  labeled(streak, `${copy('streak', { count: state.streak })}, ${copy('streakDetail')}`)
  const coins = pill(String(state.coins))
  const coin = document.createElement('span')
  coin.className = 'coin'
  coin.setAttribute('aria-hidden', 'true')
  coins.prepend(coin)
  coins.classList.add('coins-pill')
  labeled(coins, copy('coinBalance', { count: state.coins }))
  return [stars, streak, coins]
}

// What comes next stands beside the board: the picture, the name, a bar and a few words.
function ahead(picture: string, name: string, part: number, text: string) {
  const card = document.createElement('div')
  card.className = 'title-ahead'
  const image = document.createElement('img')
  image.src = picture
  image.alt = ''
  const label = document.createElement('b')
  label.textContent = name
  const meter = document.createElement('div')
  meter.className = 'meter'
  meter.setAttribute('aria-hidden', 'true')
  const fill = document.createElement('i')
  fill.style.setProperty('--part', String(part))
  meter.append(fill)
  const detail = document.createElement('span')
  detail.textContent = text
  card.append(image, label, meter, detail)
  return card
}

function chestCard(copy: Copy, count: number) {
  const key = count === 1 ? 'chestInOne' : count < 5 ? 'chestInFew' : 'chestIn'
  return ahead(glassLook.chest(false), copy('chest'), Math.max(0, 1 - count / 10), copy(key, { count }))
}

function lookCard(copy: Copy, look: { id: string; price: number }, coins: number) {
  const owned = Math.min(coins, look.price)
  return ahead(shopPicture(look.id), copy(lookName(look.id)), owned / look.price, copy('nextLookCoins', { count: owned, price: look.price }))
}

// A round glass key with its name below.
function toolKey(name: IconName, label: string, action: string, handler: () => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'title-tool'
  button.dataset.action = action
  const key = document.createElement('span')
  key.className = 'key'
  const cap = document.createElement('span')
  cap.className = 'cap'
  cap.append(icon(name))
  key.append(cap)
  const text = document.createElement('span')
  text.textContent = label
  button.append(key, text)
  button.addEventListener('click', handler)
  return button
}

export function createTitleScreen() {
  const element = document.createElement('section')
  element.className = 'title-screen'
  element.hidden = true
  element.setAttribute('aria-labelledby', 'title-logo')
  element.innerHTML = `<div class="title-pills"></div>
  <h1 class="title-logo" id="title-logo"></h1>
  <div class="title-stage" aria-hidden="true" inert></div>
  <div class="title-aheads"></div>
  <div class="title-play"></div>
  <div class="title-tools"></div>
  <p class="title-notice" role="status"></p>
  <div class="title-wait" role="progressbar"><div class="meter"><i></i></div></div>`
  const logo = element.querySelector<HTMLElement>('.title-logo')!
  const pillRow = element.querySelector<HTMLElement>('.title-pills')!
  const aheads = element.querySelector<HTMLElement>('.title-aheads')!
  const play = element.querySelector<HTMLElement>('.title-play')!
  const tools = element.querySelector<HTMLElement>('.title-tools')!
  const notice = element.querySelector<HTMLElement>('.title-notice')!
  const stage = element.querySelector<HTMLElement>('.title-stage')!
  const wait = element.querySelector<HTMLElement>('.title-wait')!

  function render(copy: Copy, state: TitleState, handlers: TitleActions) {
    element.dataset.loading = String(state.loading)
    logo.textContent = copy('title')
    wait.setAttribute('aria-label', copy('loading'))
    notice.textContent = state.notice
    notice.hidden = state.loading || !state.notice
    for (const part of [pillRow, aheads, play, tools]) part.replaceChildren()
    if (state.loading) return
    pillRow.append(...pills(copy, state))
    if (state.levelsToChest !== undefined) aheads.append(chestCard(copy, state.levelsToChest))
    if (state.nextLook) aheads.append(lookCard(copy, state.nextLook, state.coins))
    const action = state.started ? 'continue' : 'play'
    const main = actionButton(copy(action), handlers.play, true)
    main.dataset.action = action
    if (state.nextLevel !== undefined) {
      // The level is a second line of the button for the eye; the name of the button stays the action, with the level as its description.
      const target = small(copy('level', { count: state.nextLevel }))
      target.setAttribute('aria-hidden', 'true')
      main.append(target)
      main.setAttribute('aria-description', copy('level', { count: state.nextLevel }))
    }
    play.append(main)
    tools.append(
      toolKey('tune', copy('settings'), 'settings', handlers.settings),
      toolKey('levels', copy('levels'), 'levels', handlers.levels),
      toolKey('shop', copy('shop'), 'shop', handlers.shop),
    )
  }

  let timers: number[] = []

  function stopPreview() {
    for (const timer of timers) window.clearTimeout(timer)
    timers = []
  }

  // A title that is not on screen keeps no board, so the game's own board is the only one in the page.
  function hidePreview() {
    stopPreview()
    stage.replaceChildren()
  }

  let shownSize = { columns: wideLevel.width, rows: wideLevel.height }

  function showPreview(look: BoardLook, flipped: boolean, still: boolean) {
    stopPreview()
    const previewLevel = flipped ? squareLevel : wideLevel
    shownSize = { columns: previewLevel.width, rows: previewLevel.height }
    const board = createBoard(previewLevel, () => undefined, { look, flipped })
    // The title is a picture: the game's own board description stays with the game.
    board.element.querySelector('#board-layout')?.remove()
    board.element.removeAttribute('aria-describedby')
    stage.replaceChildren(board.element)
    fitPreview()
    board.show(previewLevel.initial)
    if (still) return
    const magnet = previewLevel.magnets.find((candidate) => candidate.side === 'N' && candidate.parcel === 'A')!
    const ride = () => {
      board.show(pull(previewLevel, previewLevel.initial, magnet), previewLevel.initial, magnet, 'ride')
      timers = [
        window.setTimeout(() => board.show(previewLevel.initial), previewLoop / 2),
        window.setTimeout(ride, previewLoop),
      ]
    }
    timers = [window.setTimeout(ride, previewLoop / 4)]
  }

  // The cell is a whole number of pixels, as large as the board and its frame fit.
  function fitPreview() {
    const { clientWidth: width, clientHeight: height } = stage
    const cell = Math.floor(Math.min(width / (shownSize.columns + previewSpan.columns), height / (shownSize.rows + previewSpan.rows), previewSpan.largest))
    stage.style.setProperty('--cell', `${Math.max(cell, 1)}px`)
  }
  new ResizeObserver(fitPreview).observe(stage)

  function focus(focusVisible: boolean) {
    play.querySelector<HTMLElement>('.primary')?.focus({ focusVisible })
  }

  // The coins pill is where the coins of the daily reward fly to.
  const coinsPill = () => pillRow.querySelector<HTMLElement>('.coins-pill')

  return { element, render, focus, coinsPill, showPreview, hidePreview }
}
