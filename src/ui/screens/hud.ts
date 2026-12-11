import type { Copy } from '../../game/render/board.ts'
import type { Parcel } from '../../game/logic/game.ts'
import { icon, iconButton } from '../icons.ts'
import { glassLook } from '../images.ts'

export type HudActions = {
  undo: () => void
  restart: () => void
  hint: () => void
  home: () => void
  pause: () => void
}

// What the panel shows: the moves, the goals, the stars a win would earn now and one gauge cell per move up to the third star.
export type HudState = {
  moves: number
  unit: string
  cargo: readonly { parcel: Parcel; delivered: boolean }[]
  remaining: number
  stars: number
  goal: string
  gauge: { used: number; total: number; threeStars: number }
  coins: number
  canUndo: boolean
  deadEnd: boolean
  hint: { stock: number; price: number }
  lesson: string | undefined
}

// The symbol of each parcel, the same shapes as on the pieces and docks.
const symbols: Record<Parcel, string> = {
  A: '<circle cx="12" cy="12" r="9"/>',
  B: '<path d="M10.3 4.5a2 2 0 0 1 3.4 0l7.6 12.6a2 2 0 0 1-1.7 3H4.4a2 2 0 0 1-1.7-3z"/>',
  C: '<path d="M10.6 2.6a2 2 0 0 1 2.8 0l8 8a2 2 0 0 1 0 2.8l-8 8a2 2 0 0 1-2.8 0l-8-8a2 2 0 0 1 0-2.8z"/>',
}

function element<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className: string) {
  const created = document.createElement(tag)
  created.className = className
  return created
}

// Everything around the board: the pills, the numbers, the tools and the lesson line.
export function createHud(copy: Copy, actions: HudActions, calm: () => boolean) {
  const root = element('section', 'game')
  root.hidden = true
  root.innerHTML = `<div class="side">
    <div class="logo"></div>
    <div class="chips"><span class="pill level level-label"></span><span class="pill purse"><span class="coin"></span><span class="purse-count"></span></span></div>
    <div class="info glass">
      <div class="moves"><span class="moves-count"></span><small class="moves-unit"></small></div>
      <div class="cargo" role="img"></div>
      <div class="score"><div class="stars"></div><div class="goal"></div></div>
      <div class="gauge" aria-hidden="true"></div>
    </div>
    <div class="acts"></div>
    <div class="nav"></div>
  </div>
  <div class="stage"></div>
  <p class="lesson"></p>
  <div class="sr-only" role="status" aria-atomic="true"></div>`
  const part = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const status = part('[role="status"]')

  const tool = (name: 'undo' | 'restart' | 'hint', run: () => void) => {
    const button = element('button', `tool act act-${name}`)
    button.type = 'button'
    button.addEventListener('click', run)
    const face = element('span', 'act-face')
    face.append(icon(name))
    button.append(face, element('span', 'act-label'))
    return button
  }
  const undoButton = tool('undo', actions.undo)
  const restartButton = tool('restart', actions.restart)
  const hintButton = tool('hint', actions.hint)
  const hintCost = element('span', 'cost')
  hintButton.querySelector('.act-face')!.append(hintCost)
  part('.acts').append(undoButton, restartButton, hintButton)
  const homeButton = iconButton('home', copy('home'), actions.home)
  const pauseButton = iconButton('pause', copy('pause'), actions.pause)
  homeButton.classList.add('nav-home')
  pauseButton.classList.add('nav-pause')
  part('.nav').append(homeButton, pauseButton)

  let shownStars = 3
  const starImages = [1, 2, 3].map(() => {
    const image = element('img', 'star-image')
    image.alt = ''
    image.draggable = false
    return image
  })
  part('.stars').append(...starImages)

  function translate(copy: Copy, level: number) {
    part('.logo').textContent = copy('title')
    part('.level').textContent = copy('level', { count: level })
    for (const [button, key] of [[undoButton, 'undo'], [restartButton, 'restart'], [hintButton, 'hint']] as const) {
      button.querySelector('.act-label')!.textContent = copy(key)
      // The label is hidden in a low window, so the name sits on the button.
      button.setAttribute('aria-label', copy(key))
    }
    for (const [button, key] of [[homeButton, 'home'], [pauseButton, 'pause']] as const) {
      button.setAttribute('aria-label', copy(key))
      button.title = copy(key)
    }
  }

  function show(copy: Copy, state: HudState) {
    part('.moves-count').textContent = String(state.moves)
    part('.moves-unit').textContent = state.unit
    part('.goal').textContent = state.goal
    part('.purse-count').textContent = String(state.coins)
    part('.purse').setAttribute('aria-label', `${copy('coins')}: ${state.coins}`)
    part('.score').setAttribute('role', 'img')
    part('.score').setAttribute('aria-label', copy('starsNow', { count: state.stars }))
    starImages.forEach((image, index) => {
      image.src = glassLook.star(index < state.stars)
    })
    // The star lost with this move shrinks to 0.9 and back.
    if (state.stars < shownStars && !calm()) {
      starImages[state.stars]?.animate([{ transform: 'scale(1)' }, { transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'cubic-bezier(.22, .8, .26, 1)' })
    }
    shownStars = state.stars
    const goals = part('.cargo')
    goals.setAttribute('aria-label', copy('remaining', { count: state.remaining }))
    goals.replaceChildren(...state.cargo.map(({ parcel, delivered }) => {
      const mark = element('b', delivered ? 'goal-mark delivered' : 'goal-mark')
      mark.dataset.parcel = parcel
      mark.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${symbols[parcel]}</svg>`
      return mark
    }))
    part('.gauge').replaceChildren(...Array.from({ length: state.gauge.total }, (_, index) => {
      const cell = element('i', index < state.gauge.used ? 'used' : '')
      if (index === state.gauge.threeStars) cell.classList.add('after-three')
      return cell
    }))
    undoButton.disabled = !state.canUndo
    undoButton.toggleAttribute('data-suggested', state.deadEnd)
    if (state.hint.stock > 0) hintButton.setAttribute('aria-label', `${copy('hint')}, ${copy('hintStock', { count: state.hint.stock })}`)
    else hintButton.setAttribute('aria-label', copy('hint'))
    hintCost.replaceChildren(...state.hint.stock > 0 ? [`${state.hint.stock}×`] : [element('span', 'coin'), String(state.hint.price)])
    part('.lesson').textContent = state.lesson ?? ''
    part('.lesson').hidden = !state.lesson
  }

  function announce(text: string) {
    status.textContent = text
  }

  // In a dead end the hint button only shakes Undo, and nothing is charged.
  function nudgeUndo() {
    if (calm()) return
    undoButton.animate([
      { translate: '0 0' }, { translate: '-4px 0' }, { translate: '4px 0' }, { translate: '-3px 0' }, { translate: '2px 0' }, { translate: '0 0' },
    ], { duration: 220, easing: 'ease-out' })
  }

  return { element: root, stage: part('.stage'), lesson: part('.lesson'), hintButton, homeButton, pauseButton, translate, show, announce, nudgeUndo }
}
