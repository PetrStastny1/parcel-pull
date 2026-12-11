import type { Copy } from '../../game/render/board.ts'
import type { MessageKey } from '../../i18n/index.ts'
import { pill } from '../dialog.ts'
import { icon, iconButton } from '../icons.ts'
import { worldOf } from '../images.ts'
import type { World } from '../images.ts'

export type LevelEntry = { id: number; stars: number; open: boolean; upcoming: boolean }
export type LevelsState = { entries: readonly LevelEntry[]; stars: number; starTotal: number }
export type LevelsActions = { back: () => void; enter: (id: number) => void; showWorld: (world: World) => void }

const worlds: readonly World[] = [1, 2, 3, 4, 5]
const perWorld = 20

const firstLevel = (world: World) => (world - 1) * perWorld + 1
const inWorld = (entries: readonly LevelEntry[], world: World) =>
  entries.slice(firstLevel(world) - 1, firstLevel(world) - 1 + perWorld)
const starsIn = (entries: readonly LevelEntry[], world: World) =>
  inWorld(entries, world).reduce((sum, entry) => sum + entry.stars, 0)
// A world can be looked at before it is reached, but only a reached one shows its stars.
const reached = (entries: readonly LevelEntry[], world: World) => inWorld(entries, world).some((entry) => entry.open)

function starRow(count: number) {
  const row = document.createElement('span')
  row.className = 'level-stars'
  row.setAttribute('aria-hidden', 'true')
  for (let index = 1; index <= 3; index++) {
    const star = icon('star')
    star.classList.toggle('off', index > count)
    row.append(star)
  }
  return row
}

function levelTile(copy: Copy, entry: LevelEntry, enter: (id: number) => void) {
  const tile = document.createElement('button')
  tile.type = 'button'
  tile.className = 'level-tile'
  tile.dataset.level = String(entry.id)
  tile.disabled = !entry.open
  tile.setAttribute('aria-label', copy(entry.open ? 'levelEntry' : 'lockedLevel', { count: entry.id, stars: entry.stars }))
  const number = document.createElement('span')
  number.className = 'level-number'
  number.textContent = String(entry.id)
  tile.append(number)
  if (entry.upcoming) {
    tile.classList.add('upcoming-level')
    tile.setAttribute('aria-current', 'step')
    tile.append(icon('play'))
  } else if (entry.open) {
    tile.classList.toggle('perfect', entry.stars === 3)
    tile.append(starRow(entry.stars))
  } else {
    tile.classList.add('locked')
    tile.append(icon('lock'))
  }
  tile.addEventListener('click', () => enter(entry.id))
  return tile
}

function worldTab(copy: Copy, state: LevelsState, world: World, selected: World, choose: (world: World) => void) {
  const name = copy(`world-${world}` as MessageKey)
  const range = `${firstLevel(world)}–${firstLevel(world) + perWorld - 1}`
  const open = reached(state.entries, world)
  const earned = starsIn(state.entries, world)
  const tab = document.createElement('button')
  tab.type = 'button'
  tab.className = 'world'
  tab.id = `world-tab-${world}`
  tab.setAttribute('role', 'tab')
  tab.setAttribute('aria-selected', String(world === selected))
  tab.setAttribute('aria-controls', 'level-grid')
  tab.setAttribute('aria-label', `${name}, ${range}${open ? `, ${copy('stars', { count: earned })}` : ''}`)
  tab.tabIndex = world === selected ? 0 : -1
  const title = document.createElement('em')
  title.textContent = name
  const span = document.createElement('span')
  span.textContent = range
  const mark = document.createElement('b')
  mark.setAttribute('aria-hidden', 'true')
  if (open) mark.append(icon('star'), String(earned))
  else mark.append(icon('lock'))
  tab.append(title, span, mark)
  tab.addEventListener('click', () => choose(world))
  return tab
}

export function createLevelsScreen(calm: () => boolean) {
  const element = document.createElement('section')
  element.className = 'levels-screen'
  element.hidden = true
  element.setAttribute('aria-labelledby', 'levels-heading')
  element.innerHTML = `<div class="levels-panel">
    <div class="levels-top"><h1 id="levels-heading"></h1></div>
    <div class="worlds" role="tablist"></div>
    <p class="world-name"></p>
  </div>
  <div class="level-grid" role="tabpanel" id="level-grid"></div>`
  const top = element.querySelector<HTMLElement>('.levels-top')!
  const heading = element.querySelector<HTMLElement>('#levels-heading')!
  const tabs = element.querySelector<HTMLElement>('.worlds')!
  const worldName = element.querySelector<HTMLElement>('.world-name')!
  const grid = element.querySelector<HTMLElement>('.level-grid')!
  let selected: World = 1

  function render(copy: Copy, state: LevelsState, actions: LevelsActions) {
    function choose(world: World) {
      selected = world
      actions.showWorld(world)
      draw()
      if (!calm()) grid.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.22, .8, .26, 1)' })
      tabs.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()
    }

    function draw() {
      heading.textContent = copy('levels')
      const total = pill(String(state.stars), 'star')
      total.setAttribute('role', 'group')
      total.setAttribute('aria-label', `${copy('earnedStars')}: ${state.stars} ${copy('ofTotal', { total: state.starTotal })}`)
      top.replaceChildren(iconButton('back', copy('back'), actions.back), heading, total)
      tabs.replaceChildren(...worlds.map((world) => worldTab(copy, state, world, selected, choose)))
      const got = document.createElement('span')
      got.className = 'world-stars'
      got.append(icon('star'), `${starsIn(state.entries, selected)} ${copy('ofTotal', { total: perWorld * 3 })}`)
      worldName.replaceChildren(copy(`world-${selected}` as MessageKey), got)
      grid.setAttribute('aria-labelledby', `world-tab-${selected}`)
      grid.replaceChildren(...inWorld(state.entries, selected).map((entry) => levelTile(copy, entry, actions.enter)))
    }

    tabs.onkeydown = (event) => {
      const steps: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
      const target = event.key === 'Home' ? 1 : event.key === 'End' ? worlds.length : selected + (steps[event.key] ?? NaN)
      const world = worlds.find((candidate) => candidate === target)
      if (world === undefined) return
      event.preventDefault()
      choose(world)
    }
    draw()
  }

  // Opens on the world of the level to play next.
  function show(levelId: number) {
    selected = worldOf(levelId)
    return selected
  }

  function focus() {
    const target = grid.querySelector<HTMLElement>('.upcoming-level') ?? grid.querySelector<HTMLElement>('.level-tile:enabled') ??
      tabs.querySelector<HTMLElement>('[aria-selected="true"]')
    target?.focus()
  }

  return { element, render, show, focus }
}
