import { pull } from '../../game/logic/game.ts'
import type { Level } from '../../game/logic/game.ts'
import { createBoard } from '../../game/render/board.ts'
import type { BoardLook, Copy } from '../../game/render/board.ts'
import { parseBoard } from '../../levels/boards.ts'
import { actionButton, pill, toolButton } from '../dialog.ts'

// The small board of the title: one parcel rides into its dock, again and again.
const previewLevel: Level = { ...parseBoard(0, ['B..', '..C', '.A#'], ['N2A', 'E1B', 'W2C', 'S3']), minimum: 1 }
const previewLoop = 4800
const previewSpan = { columns: 1.64, rows: 1.94, largest: 190 }

export type TitleState = {
  loading: boolean
  // Something to go on with: a saved run or a finished level.
  started: boolean
  // The first level not finished yet; none once the whole campaign is done.
  nextLevel: number | undefined
  stars: number
  starTotal: number
  streak: number
  coins: number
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

export function createTitleScreen() {
  const element = document.createElement('section')
  element.className = 'title-screen'
  element.hidden = true
  element.setAttribute('aria-labelledby', 'title-logo')
  element.innerHTML = `<div class="title-panel">
    <h1 class="title-logo" id="title-logo"></h1>
    <div class="title-pills"></div>
    <div class="title-play"></div>
    <div class="title-tools"></div>
    <p class="title-notice" role="status"></p>
  </div>
  <div class="title-stage" aria-hidden="true" inert></div>
  <div class="title-wait" role="progressbar"><div class="meter"><i></i></div></div>`
  const logo = element.querySelector<HTMLElement>('.title-logo')!
  const pillRow = element.querySelector<HTMLElement>('.title-pills')!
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
    for (const part of [pillRow, play, tools]) part.replaceChildren()
    if (state.loading) return
    pillRow.append(...pills(copy, state))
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
    const add = (name: 'levels' | 'shop' | 'settings', handler: () => void) => {
      const tool = toolButton(name === 'settings' ? 'tune' : name, copy(name), handler)
      tool.dataset.action = name
      tools.append(tool)
    }
    add('levels', handlers.levels)
    add('shop', handlers.shop)
    add('settings', handlers.settings)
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

  function showPreview(look: BoardLook, flipped: boolean, still: boolean) {
    stopPreview()
    const board = createBoard(previewLevel, () => undefined, { look, flipped })
    // The title is a picture: the game's own board description stays with the game.
    board.element.querySelector('#board-layout')?.remove()
    board.element.removeAttribute('aria-describedby')
    stage.replaceChildren(board.element)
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
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect
    const cell = Math.floor(Math.min(width / (3 + previewSpan.columns), height / (3 + previewSpan.rows), previewSpan.largest))
    stage.style.setProperty('--cell', `${Math.max(cell, 1)}px`)
  }).observe(stage)

  function focus(focusVisible: boolean) {
    play.querySelector<HTMLElement>('.primary')?.focus({ focusVisible })
  }

  // The coins pill is where the coins of the daily reward fly to.
  const coinsPill = () => pillRow.querySelector<HTMLElement>('.coins-pill')

  return { element, render, focus, coinsPill, showPreview, hidePreview }
}
