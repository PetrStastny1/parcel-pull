import type { Copy } from '../../game/render/board.ts'
import type { Parcel } from '../../game/logic/game.ts'
import { icon } from '../icons.ts'
import type { IconName } from '../icons.ts'

export type HudActions = {
  undo: () => void
  restart: () => void
  hint: () => void
  home: () => void
  pause: () => void
}

// What the HUD shows: the moves, the goals, the stars a win would earn now and one gauge cell per move up to the third star.
export type HudState = {
  moves: number
  cargo: readonly { parcel: Parcel; delivered: boolean }[]
  remaining: number
  stars: number
  goal: string
  gauge: { used: number; total: number; threeStars: number }
  coins: number
  canUndo: boolean
  deadEnd: boolean
  // The hint is paid from the stock first, then by a video when coins fall short, otherwise by coins.
  hint: { stock: number; price: number; video: boolean }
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

// Nothing here has a panel: every group stands on the hall by itself. The groups are placed by hud.css.
export function createHud(actions: HudActions, calm: () => boolean) {
  const root = element('section', 'game')
  root.hidden = true
  root.innerHTML = `<div class="pill chip level-label"></div>
  <div class="pill chip purse"><span class="coin"></span><span class="purse-count num"></span></div>
  <div class="tally">
    <div class="moves"><small class="moves-label"></small><b class="moves-count num"></b></div>
    <div class="score" role="img"><div class="stars"></div><div class="goal"></div></div>
    <div class="gauge" aria-hidden="true"></div>
    <div class="cargo" role="img"></div>
  </div>
  <div class="stage"></div>
  <p class="lesson"></p>
  <div class="keys"><div class="acts"></div><div class="nav"></div></div>
  <div class="sr-only" role="status" aria-atomic="true"></div>`
  const part = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const status = part('[role="status"]')

  // A round steel key with a white cap; it has no label, the name sits on the button.
  const key = (className: string, name: IconName, run: () => void) => {
    const button = element('button', `key ${className}`)
    button.type = 'button'
    const cap = element('span', 'cap')
    cap.append(icon(name))
    button.append(cap)
    button.addEventListener('click', run)
    return button
  }
  const undoButton = key('act act-undo', 'undo', actions.undo)
  const hintButton = key('act act-hint', 'hint', actions.hint)
  const restartButton = key('act act-restart', 'restart', actions.restart)
  const homeButton = key('nav-home', 'home', actions.home)
  const pauseButton = key('nav-pause', 'pause', actions.pause)
  const price = element('b', 'price num')
  hintButton.append(price)
  part('.acts').append(undoButton, hintButton, restartButton)
  // Keyboard order is Undo, Hint, Restart, Pause, Home; the home key stands first in the row.
  part('.nav').append(pauseButton, homeButton)

  let shownStars = 3
  const starImages = [1, 2, 3].map(() => {
    const image = icon('star')
    image.classList.add('hud-star')
    return image
  })
  part('.stars').append(...starImages)

  function name(button: HTMLElement, label: string) {
    button.setAttribute('aria-label', label)
    button.title = label
  }

  function translate(copy: Copy, level: number) {
    part('.level-label').textContent = copy('level', { count: level })
    part('.moves-label').textContent = copy('movesLabel')
    name(undoButton, copy('undo'))
    name(restartButton, copy('restart'))
    name(homeButton, copy('home'))
    name(pauseButton, copy('pause'))
  }

  function show(copy: Copy, state: HudState) {
    part('.moves-count').textContent = String(state.moves)
    part('.moves-count').classList.toggle('long', state.moves > 99)
    part('.goal').textContent = state.goal
    part('.purse-count').textContent = String(state.coins)
    part('.purse').setAttribute('aria-label', `${copy('coins')}: ${state.coins}`)
    part('.score').setAttribute('aria-label', copy('starsNow', { count: state.stars }))
    starImages.forEach((image, index) => {
      image.classList.toggle('off', index >= state.stars)
    })
    // The star lost with this move shrinks to 0.9 and back.
    if (state.stars < shownStars && !calm()) {
      starImages[state.stars]?.animate([{ transform: 'scale(1)' }, { transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'cubic-bezier(.22, .8, .26, 1)' })
    }
    shownStars = state.stars
    const goals = part('.cargo')
    goals.setAttribute('aria-label', copy('remaining', { count: state.remaining }))
    // The goals of a running level stay in place, so only the one just reached lights up.
    if (Array.from(goals.children, (socket) => (socket as HTMLElement).dataset.parcel).join() !== state.cargo.map(({ parcel }) => parcel).join()) {
      goals.replaceChildren(...state.cargo.map(({ parcel }) => {
        const socket = element('b', 'goal-mark')
        socket.dataset.parcel = parcel
        socket.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${symbols[parcel]}</svg>`
        return socket
      }))
    }
    state.cargo.forEach(({ delivered }, index) => goals.children[index].classList.toggle('delivered', delivered))
    part('.gauge').replaceChildren(...Array.from({ length: state.gauge.total }, (_, index) => {
      const cell = element('i', index < state.gauge.used ? 'used' : '')
      if (index === state.gauge.threeStars) cell.classList.add('after-three')
      return cell
    }))
    undoButton.disabled = !state.canUndo
    undoButton.toggleAttribute('data-suggested', state.deadEnd)
    const { stock, price: cost, video } = state.hint
    if (stock > 0) {
      name(hintButton, `${copy('hint')}, ${copy('hintStock', { count: stock })}`)
      price.replaceChildren(`${stock}×`)
    } else if (video) {
      name(hintButton, `${copy('hint')}, ${copy('hintForVideo')}`)
      price.replaceChildren(icon('video'))
    } else {
      name(hintButton, `${copy('hint')}, ${copy('buyHint', { count: cost })}`)
      price.replaceChildren(element('span', 'coin'), String(cost))
    }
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
