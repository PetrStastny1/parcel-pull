import type { Copy } from '../../game/render/board.ts'
import { starRating } from '../dialog.ts'
import { icon, iconButton, labeledIconButton } from '../icons.ts'

export type HudActions = {
  undo: () => void
  restart: () => void
  hint: () => void
  home: () => void
  toggleSound: () => void
  settings: () => void
  pause: () => void
}

export type HudState = { moves: number; parcelsLeft: number; stars: number; canUndo: boolean; deadEnd: boolean }

// Everything around the board: the header, the numbers, the tools and the bar in the corner.
export function createHud(copy: Copy, actions: HudActions) {
  const element = document.createElement('section')
  element.className = 'game'
  element.hidden = true
  element.innerHTML = `<header class="game-header"><div class="brand"></div><div class="level-label"></div></header>
  <div class="stage"></div>
  <div class="controls">
    <p class="objective"></p>
    <div class="move-count"><div class="moves"></div><div class="stars-now"></div></div>
    <div class="remaining"></div>
    <div class="game-actions"></div>
    <div class="sr-only" role="status" aria-atomic="true"></div>
  </div>
  <div class="game-toolbar"></div>`
  const part = (selector: string) => element.querySelector<HTMLElement>(selector)!
  const status = part('[role="status"]')

  const undoButton = labeledIconButton('undo', copy('undo'), actions.undo)
  const restartButton = labeledIconButton('restart', copy('restart'), actions.restart)
  const hintButton = labeledIconButton('hint', copy('hint'), actions.hint)
  hintButton.classList.add('game-hint')
  part('.game-actions').append(undoButton, restartButton, hintButton)

  const homeButton = iconButton('home', copy('home'), actions.home)
  const soundButton = iconButton('soundOn', copy('sound'), actions.toggleSound)
  const settingsButton = iconButton('settings', copy('settings'), actions.settings)
  const pauseButton = iconButton('pause', copy('pause'), actions.pause)
  const toolbar = part('.game-toolbar')
  toolbar.append(homeButton, soundButton, settingsButton, pauseButton)

  function translate(copy: Copy, level: number) {
    part('.brand').textContent = copy('title')
    part('.level-label').textContent = copy('level', { count: level })
    const objective = part('.objective')
    objective.textContent = copy('objective')
    // The rule is a reminder for the first boards only; later boards keep the panel to the numbers and actions.
    objective.hidden = level > 5
    for (const [button, key] of [[undoButton, 'undo'], [restartButton, 'restart'], [hintButton, 'hint']] as const) {
      button.querySelector('.icon-action-label')!.textContent = copy(key)
    }
    for (const [button, key] of [[homeButton, 'home'], [soundButton, 'sound'], [settingsButton, 'settings'], [pauseButton, 'pause']] as const) {
      button.setAttribute('aria-label', copy(key))
      button.title = copy(key)
    }
  }

  function show(copy: Copy, { moves, parcelsLeft, stars, canUndo, deadEnd }: HudState) {
    part('.moves').textContent = copy('moves', { count: moves })
    // The stars a win would earn with the moves made so far.
    part('.stars-now').replaceChildren(starRating(stars, 3, copy('starsNow', { count: stars })))
    part('.remaining').textContent = copy('remaining', { count: parcelsLeft })
    undoButton.disabled = !canUndo
    undoButton.toggleAttribute('data-suggested', deadEnd)
  }

  function showSound(audible: boolean) {
    soundButton.querySelector('.icon')?.replaceWith(icon(audible ? 'soundOn' : 'soundOff'))
    soundButton.setAttribute('aria-pressed', String(audible))
  }

  function announce(text: string) {
    status.textContent = text
  }

  return {
    element, stage: part('.stage'), header: part('.game-header'), controls: part('.controls'), toolbar,
    hintButton, homeButton, settingsButton, translate, show, showSound, announce,
  }
}
