import { isGateOpen, isRepelling } from '../logic/game.ts'
import type { Level, Magnet, Parcel, Side, State } from '../logic/game.ts'
import type { MessageKey } from '../../i18n/index.ts'

export type Copy = (key: MessageKey, values?: Record<string, string | number>) => string
export type TutorialLane = 'none' | 'full' | 'dock-edge'
export type TutorialFeature = 'crate' | 'toggle' | 'switch' | 'gate'
const parcels = ['A', 'B', 'C'] as const
type Piece = Parcel | 'crate'
const sides: Record<Side, MessageKey> = { N: 'north', E: 'east', S: 'south', W: 'west' }
// Color alone pairs a parcel with its dock, so the screen reader names the color, not the letter.
const dockColors: Record<Parcel, MessageKey> = { A: 'dockCyan', B: 'dockAmber', C: 'dockMagenta' }
const parcelColors: Record<Parcel, MessageKey> = { A: 'parcelCyan', B: 'parcelAmber', C: 'parcelMagenta' }
const arrows: Record<Side, string> = { N: '↑', E: '→', S: '↓', W: '←' }
const opposite: Record<Side, Side> = { N: 'S', E: 'W', S: 'N', W: 'E' }
const directions: Record<Side, [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }

function tile(column: number, row: number, className: string) {
  const element = document.createElement('div')
  element.className = className
  place(element, column, row)
  return element
}

function place(element: HTMLElement, column: number, row: number) {
  element.style.setProperty('--column', String(column))
  element.style.setProperty('--row', String(row))
}

// A slide from an offset in cells: the parcel stretches along its path, squashes as it stops and hops once.
function slide(dx: number, dy: number): Keyframe[] {
  const along = dx === 0 ? (scale: number, across: number) => `scale(${across}, ${scale})` : (scale: number, across: number) => `scale(${scale}, ${across})`
  const at = (share: number) => `translate(calc(var(--cell) * ${dx * share}), calc(var(--cell) * ${dy * share}))`
  return [
    { transform: `${at(1)} ${along(1, 1)}`, easing: 'cubic-bezier(.45, 0, .7, 1)' },
    { transform: `${at(0.2)} ${along(1.1, 0.92)}`, offset: 0.5, easing: 'ease-out' },
    { transform: `${at(0)} ${along(0.86, 1.1)}`, offset: 0.68, easing: 'ease-out' },
    { transform: `${at(0)} ${along(1.1, 1.1)}`, offset: 0.84, easing: 'ease-in' },
    { transform: `${at(0)} ${along(1, 1)}` },
  ]
}

// The glyph names the direction for tests and copy; CSS draws the neon chevron from data-direction.
function point(arrow: HTMLElement, direction: Side) {
  arrow.textContent = arrows[direction]
  arrow.dataset.direction = direction
}

function cellPosition(level: Level, index: number): [number, number] {
  return [index % level.width + 1, Math.floor(index / level.width) + 1]
}

function magnetPosition(magnet: Magnet, level: Level): [number, number] {
  const line = magnet.index + 1
  if (magnet.side === 'N') return [line, 0]
  if (magnet.side === 'E') return [level.width + 1, line]
  if (magnet.side === 'S') return [line, level.height + 1]
  return [0, line]
}

export function createBoard(level: Level, activate: (magnet: Magnet) => void) {
  const element = document.createElement('div')
  element.className = 'board'
  element.setAttribute('role', 'group')
  element.setAttribute('aria-describedby', 'board-layout')
  const layout = document.createElement('p')
  layout.id = 'board-layout'
  layout.className = 'sr-only'
  element.append(layout)
  element.style.setProperty('--columns', String(level.width + 2))
  element.style.setProperty('--rows', String(level.height + 2))
  const bed = tile(1, 1, 'board-bed')
  bed.setAttribute('aria-hidden', 'true')
  element.append(bed)

  const cells = Array.from({ length: level.width * level.height }, (_, index) => {
    const cell = tile(index % level.width + 1, Math.floor(index / level.width) + 1, 'cell')
    if (level.walls.has(index)) cell.classList.add('wall')
    if (level.gate?.switch === index) cell.classList.add('switch')
    if (level.gate?.cell === index) cell.classList.add('gate')
    cell.setAttribute('aria-hidden', 'true')
    element.append(cell)
    return cell
  })

  const magnets = new Map<Magnet, HTMLButtonElement>()
  const clockwise = [...level.magnets].sort((first, second) => {
    const order = 'NESW'.indexOf(first.side) - 'NESW'.indexOf(second.side)
    return order || (first.side === 'S' || first.side === 'W' ? -1 : 1) * (first.index - second.index)
  })
  for (const magnet of clockwise) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = magnet.toggle === undefined ? 'magnet' : 'magnet toggle'
    button.dataset.magnet = magnet.id
    button.dataset.side = magnet.side
    place(button, ...magnetPosition(magnet, level))
    const arrow = document.createElement('span')
    arrow.className = 'magnet-arrow'
    point(arrow, magnet.side)
    arrow.setAttribute('aria-hidden', 'true')
    button.append(arrow)
    if (magnet.parcel) {
      button.classList.add('dock')
      button.dataset.parcel = magnet.parcel
    }
    let touchEndedOutside = false
    button.addEventListener('pointerdown', () => { touchEndedOutside = false })
    button.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'touch') return
      const end = document.elementFromPoint(event.clientX, event.clientY)
      touchEndedOutside = !button.contains(end)
    })
    button.addEventListener('click', (event) => {
      if (!touchEndedOutside || event.detail === 0) activate(magnet)
      touchEndedOutside = false
    })
    element.append(button)
    magnets.set(magnet, button)
  }

  const boxes = Object.fromEntries(parcels.map((parcel) => {
    const box = tile(0, 0, 'parcel')
    box.dataset.parcel = parcel
    box.setAttribute('aria-hidden', 'true')
    element.append(box)
    return [parcel, box] as const
  })) as Record<Parcel, HTMLDivElement>
  const crate = level.initial.crate === undefined ? undefined : tile(0, 0, 'crate')
  if (crate) {
    crate.setAttribute('aria-hidden', 'true')
    element.append(crate)
  }
  const pieces: [Piece, HTMLDivElement][] = parcels.map((parcel) => [parcel, boxes[parcel]])
  if (crate) pieces.push(['crate', crate])

  const magnetLabel = (copy: Copy, magnet: Magnet, state: State) => {
    const values = { side: copy(sides[magnet.side]), index: magnet.index + 1 }
    if (magnet.parcel) return copy('dock', { ...values, color: copy(dockColors[magnet.parcel]) })
    if (magnet.toggle === undefined) return copy('magnet', values)
    return copy(isRepelling(state, magnet) ? 'toggleMagnetPushing' : 'toggleMagnetPulling', values)
  }

  const describe = (copy: Copy, state: State) => {
    const at = (index: number) => {
      const [column, row] = cellPosition(level, index)
      return { column, row }
    }
    element.setAttribute('aria-label', copy('board'))
    layout.textContent = [
      copy('boardSize', { columns: level.width, rows: level.height }),
      ...Array.from(level.walls, (index) => copy('wallPosition', at(index))),
      ...level.gate ? [copy('switchPosition', at(level.gate.switch)), copy('gatePosition', at(level.gate.cell))] : [],
    ].join(' ')
    for (const [magnet, button] of magnets) {
      button.setAttribute('aria-label', magnetLabel(copy, magnet, state))
      button.classList.toggle('fulfilled', Boolean(magnet.parcel && state[magnet.parcel] < 0))
    }
    return [
      ...parcels.filter((parcel) => state[parcel] >= 0).map((parcel) => copy('parcelPosition', { color: copy(parcelColors[parcel]), ...at(state[parcel]) })),
      ...state.crate === undefined ? [] : [copy('cratePosition', at(state.crate))],
      ...level.gate ? [copy(isGateOpen(level, state) ? 'gateIsOpen' : 'gateIsClosed')] : [],
    ].join(' ')
  }

  const sparks = (magnet: Magnet, piece: Piece, delay: number) => {
    const [column, row] = magnetPosition(magnet, level)
    for (let index = 0; index < 10; index++) {
      const spark = tile(column, row, 'spark')
      spark.dataset.parcel = piece
      spark.setAttribute('aria-hidden', 'true')
      element.append(spark)
      const angle = (index / 10) * 2 * Math.PI
      const reach = 0.35 + (index % 3) * 0.12
      const flight = spark.animate([
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(calc(var(--cell) * ${Math.cos(angle) * reach}), calc(var(--cell) * ${Math.sin(angle) * reach})) scale(.2)`, opacity: 0 },
      ], { delay, duration: 360, easing: 'cubic-bezier(.2, .7, .3, 1)' })
      flight.onfinish = () => spark.remove()
      flight.oncancel = () => spark.remove()
    }
  }

  const dockAfterglows = new Set<Animation>()
  const cancelDockAfterglows = () => {
    for (const animation of dockAfterglows) animation.cancel()
    dockAfterglows.clear()
  }

  let revision = 0
  const show = (state: State, previous?: State, magnet?: Magnet, duration = 0) => {
    const frame = ++revision
    if (previous && !magnet) cancelDockAfterglows()
    if (level.gate) cells[level.gate.cell].dataset.open = String(isGateOpen(level, state))
    for (const [candidate, button] of magnets) {
      if (candidate.toggle === undefined) continue
      const repelling = isRepelling(state, candidate)
      const polarity = repelling ? 'push' : 'pull'
      const arrow = button.querySelector<HTMLElement>('.magnet-arrow')
      if (arrow) point(arrow, repelling ? opposite[candidate.side] : candidate.side)
      button.dataset.polarity = polarity
    }
    for (const [piece, box] of pieces) {
      for (const animation of box.getAnimations()) {
        // A new turn may replace the parcel animation just as the dock starts glowing.
        animation.oncancel = null
        animation.cancel()
      }
      // Delivered parcels are -1; the crate is listed only on boards that have one and never leaves.
      const next = state[piece] ?? -1
      const old = previous?.[piece] ?? next
      box.hidden = next < 0
      if (next < 0 && (old < 0 || !magnet || !duration)) continue
      const [column, row] = cellPosition(level, next < 0 ? old : next)
      place(box, column, row)
      if (!duration || next === old) continue
      if (next < 0 && magnet) {
        const [dx, dy] = directions[magnet.side]
        box.hidden = false
        // The parcel slides into the dock's mouth and shrinks into it, then the dock flares and sparks.
        const delivery = box.animate([
          { transform: 'translate(0, 0)', opacity: 1 },
          { transform: `translate(calc(var(--cell) * ${dx * 0.8}), calc(var(--cell) * ${dy * 0.8})) scale(.8)`, opacity: 1, offset: 0.7 },
          { transform: `translate(calc(var(--cell) * ${dx}), calc(var(--cell) * ${dy})) scale(.35)`, opacity: 0 },
        ], { duration, easing: 'ease-in', fill: 'forwards' })
        sparks(magnet, piece, duration * 0.7)
        const afterglow = magnets.get(magnet)?.animate([
          { filter: 'brightness(1.9) drop-shadow(0 0 calc(var(--cell) * .25) var(--parcel-color))' },
          { filter: 'brightness(1) drop-shadow(0 0 0 transparent)' },
        ], { delay: duration * 0.7, duration: 320, easing: 'ease-out' })
        if (afterglow) {
          dockAfterglows.add(afterglow)
          const forgetAfterglow = () => dockAfterglows.delete(afterglow)
          afterglow.onfinish = forgetAfterglow
          afterglow.oncancel = forgetAfterglow
          delivery.oncancel = () => afterglow.cancel()
        }
        delivery.onfinish = () => {
          if (revision === frame && delivery.playState === 'finished') box.hidden = true
          delivery.oncancel = null
          delivery.cancel()
        }
      } else if (old < 0) {
        box.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration, easing: 'ease-out' })
      } else {
        box.animate(slide(old % level.width + 1 - column, Math.floor(old / level.width) + 1 - row), { duration })
      }
    }
  }

  const pulse = (magnet: Magnet, blocked: boolean, duration: number, mismatch: Parcel | undefined, staticPulse: boolean) => {
    if (blocked && !staticPulse) {
      magnets.get(magnet)?.animate([
        { translate: '0 0' }, { translate: '-4px 0' }, { translate: '4px 0' }, { translate: '-3px 0' }, { translate: '2px 0' }, { translate: '0 0' },
      ], { duration: 240, easing: 'ease-out' })
    }
    if (!staticPulse) {
      magnets.get(magnet)?.querySelector('.magnet-arrow')?.animate([
        { filter: 'brightness(1.8) drop-shadow(0 0 3px currentColor) drop-shadow(0 0 10px currentColor)' },
        { filter: 'drop-shadow(0 0 1.5px currentColor) drop-shadow(0 0 4px currentColor)' },
      ], { duration: 360, easing: 'ease-out' })
    }
    const paint = blocked ? 'var(--blocked-pulse)' : 'var(--lane-pulse)'
    const easing = staticPulse ? 'steps(1, end)' : 'ease-out'
    for (const index of magnet.lane) {
      if (!level.walls.has(index)) {
        cells[index].animate([{ backgroundColor: paint }, { backgroundColor: 'var(--cell-bg)' }], { duration, easing })
      }
    }
    const outline = mismatch ? 'var(--warning)' : paint
    magnets.get(magnet)?.animate([{ outline: `3px solid ${outline}` }, { outline: '3px solid transparent' }], { duration, easing })
    if (mismatch) {
      boxes[mismatch].animate([{ outline: '3px solid var(--warning)' }, { outline: '3px solid transparent' }], { duration: 100, easing })
    }
  }

  const tutorial = (ids: readonly string[], lane: TutorialLane, matchParcels = false, features: readonly TutorialFeature[] = []) => {
    for (const cell of cells) cell.classList.remove('tutorial-cell', 'tutorial-dock-edge')
    for (const [magnet, button] of magnets) {
      const highlighted = ids.includes(magnet.id)
      button.classList.toggle('tutorial-magnet', highlighted && lane !== 'dock-edge')
      button.classList.toggle('tutorial-feature', magnet.toggle !== undefined && features.includes('toggle'))
      if (!highlighted) continue
      if (lane === 'full') {
        for (const index of magnet.lane) cells[index].classList.add('tutorial-cell')
      } else if (lane === 'dock-edge') {
        cells[magnet.lane[0]].classList.add('tutorial-cell', 'tutorial-dock-edge')
      }
    }
    for (const parcel of parcels) boxes[parcel].classList.toggle('tutorial-parcel', matchParcels)
    crate?.classList.toggle('tutorial-feature', features.includes('crate'))
    if (level.gate) {
      cells[level.gate.switch].classList.toggle('tutorial-feature', features.includes('switch'))
      cells[level.gate.cell].classList.toggle('tutorial-feature', features.includes('gate'))
    }
  }

  let hintButton: HTMLButtonElement | undefined
  const highlightHint = (magnet?: Magnet, description?: string) => {
    hintButton?.classList.remove('hint-magnet')
    hintButton?.removeAttribute('aria-description')
    hintButton = magnet && magnets.get(magnet)
    hintButton?.classList.add('hint-magnet')
    if (description) hintButton?.setAttribute('aria-description', description)
    return hintButton?.getAttribute('aria-label')
  }

  return { element, describe, show, pulse, tutorial, highlightHint, cancelDockAfterglows, focus: (focusVisible: boolean) => magnets.values().next().value?.focus({ focusVisible }) }
}
