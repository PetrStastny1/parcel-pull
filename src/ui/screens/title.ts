import type { Copy } from '../../game/render/board.ts'
import type { MessageKey } from '../../i18n/index.ts'
import { actionButton } from '../dialog.ts'
import { icon, iconButton } from '../icons.ts'

const sceneCells = 4

export type TitleState = {
  loading: boolean
  // Something to go on with: a saved run or a finished level.
  started: boolean
  completed: number
  levelCount: number
  stars: number
  streak: number
  coins: number
  notice: string
}

export type TitleActions = { play: () => void; newGame: () => void; levels: () => void; settings: () => void; shop: () => void }

function shopButton(copy: Copy, coins: number, open: () => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.action = 'shop'
  button.textContent = String(coins)
  button.setAttribute('aria-label', copy('shopBalance', { count: coins }))
  button.addEventListener('click', open)
  return button
}

export function createTitleScreen(copy: Copy, toggleSound: () => void) {
  const element = document.createElement('section')
  element.className = 'title-screen'
  element.hidden = true
  element.setAttribute('aria-labelledby', 'title-logo')
  element.innerHTML = `<div class="title-card">
    <div class="title-hero">
      <div class="title-scene" aria-hidden="true">
        <span class="scene-dock" data-parcel="A"><span class="magnet-arrow" data-direction="W">←</span></span>
        ${'<span class="scene-cell"></span>'.repeat(sceneCells)}
        <span class="scene-parcel" data-parcel="A"></span>
      </div>
      <h1 class="title-logo" id="title-logo"></h1>
    </div>
    <div class="title-panel">
      <dl class="title-progress"></dl>
      <p class="title-notice" role="status"></p>
      <div class="title-actions"></div>
    </div>
  </div>`
  const logo = element.querySelector<HTMLElement>('.title-logo')!
  const progress = element.querySelector<HTMLElement>('.title-progress')!
  const notice = element.querySelector<HTMLElement>('.title-notice')!
  const actions = element.querySelector<HTMLElement>('.title-actions')!

  function entry(label: string, value: string | HTMLElement) {
    const item = document.createElement('div')
    const term = document.createElement('dt')
    term.textContent = label
    const detail = document.createElement('dd')
    detail.append(value)
    item.append(term, detail)
    return item
  }

  const soundButton = iconButton('soundOn', copy('sound'), toggleSound)
  soundButton.classList.add('title-sound')
  element.append(soundButton)

  function translate(copy: Copy) {
    soundButton.setAttribute('aria-label', copy('sound'))
    soundButton.title = copy('sound')
  }

  function showSound(audible: boolean) {
    soundButton.querySelector('.icon')?.replaceWith(icon(audible ? 'soundOn' : 'soundOff'))
    soundButton.setAttribute('aria-pressed', String(audible))
  }

  function render(copy: Copy, state: TitleState, handlers: TitleActions) {
    logo.textContent = copy('title')
    const starsEntry = entry(copy('earnedStars'), `★ ${state.stars} / ${state.levelCount * 3}`)
    starsEntry.className = 'title-stars'
    const streakEntry = entry(copy('winStreak'), String(state.streak))
    streakEntry.className = 'title-streak'
    const coinsEntry = entry(copy('coins'), state.loading ? String(state.coins) : shopButton(copy, state.coins, handlers.shop))
    coinsEntry.className = 'title-coins'
    progress.replaceChildren(
      entry(copy('completedLevels'), `${state.completed} / ${state.levelCount}`), starsEntry, streakEntry, coinsEntry,
    )
    notice.textContent = state.notice
    notice.hidden = !state.notice
    actions.replaceChildren()
    soundButton.hidden = state.loading
    if (state.loading) return
    const add = (key: MessageKey, handler: () => void, primary = false) => {
      const button = actionButton(copy(key), handler, primary)
      button.dataset.action = key
      actions.append(button)
    }
    add(state.started ? 'continue' : 'play', handlers.play, true)
    if (state.started) add('newGame', handlers.newGame)
    add('levels', handlers.levels)
    add('settings', handlers.settings)
  }

  function focus() {
    actions.querySelector<HTMLElement>('.primary')?.focus()
  }

  return {
    element, card: element.querySelector<HTMLElement>('.title-card')!, progress, translate, showSound, render, focus,
  }
}
