import { isGateOpen, isRepelling } from '../logic/game.ts'
import type { Level, Magnet, Parcel, Side, State } from '../logic/game.ts'
import type { MessageKey } from '../../i18n/index.ts'

export type Copy = (key: MessageKey, values?: Record<string, string | number>) => string
export type TutorialLane = 'none' | 'full' | 'dock-edge'
export type TutorialFeature = 'crate' | 'toggle' | 'switch' | 'gate'
const parcels = ['A', 'B', 'C'] as const
type Piece = Parcel | 'crate'
const sides: Record<Side, MessageKey> = { N: 'north', E: 'east', S: 'south', W: 'west' }
const arrows: Record<Side, string> = { N: '↑', E: '→', S: '↓', W: '←' }
const repelArrows: Record<Side, string> = { N: '↓', E: '←', S: '↑', W: '→' }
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

function symbol(parcel: Parcel) {
  const shape = document.createElement('span')
  shape.className = 'parcel-symbol'
  shape.dataset.parcel = parcel
  shape.setAttribute('aria-hidden', 'true')
  return shape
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
    arrow.textContent = arrows[magnet.side]
    arrow.setAttribute('aria-hidden', 'true')
    button.append(arrow)
    if (magnet.parcel) {
      button.classList.add('dock')
      button.dataset.parcel = magnet.parcel
      button.append(symbol(magnet.parcel))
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
    box.append(symbol(parcel))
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
    const values = { side: copy(sides[magnet.side]), index: magnet.index + 1, parcel: magnet.parcel ?? '' }
    if (magnet.parcel) return copy('dock', values)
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
      ...parcels.filter((parcel) => state[parcel] >= 0).map((parcel) => copy('parcelPosition', { parcel, ...at(state[parcel]) })),
      ...state.crate === undefined ? [] : [copy('cratePosition', at(state.crate))],
      ...level.gate ? [copy(isGateOpen(level, state) ? 'gateIsOpen' : 'gateIsClosed')] : [],
    ].join(' ')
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
      button.dataset.polarity = repelling ? 'push' : 'pull'
      const arrow = button.querySelector('.magnet-arrow')
      if (arrow) arrow.textContent = (repelling ? repelArrows : arrows)[candidate.side]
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
        const delivery = box.animate([
          { transform: 'translate(0, 0)', opacity: 1 },
          { transform: `translate(calc(var(--cell) * ${dx}), calc(var(--cell) * ${dy})) scale(.65)`, opacity: 0 },
        ], { duration, easing: 'ease-out', fill: 'forwards' })
        const afterglow = magnets.get(magnet)?.animate([
          { boxShadow: '0 0 0 4px var(--lane-pulse)' },
          { boxShadow: '0 0 0 8px transparent' },
        ], { delay: duration, duration: 120, easing: 'ease-out' })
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
      } else {
        const start = old < 0
          ? { transform: 'scale(.5)', opacity: 0 }
          : { transform: `translate(calc(var(--cell) * ${old % level.width + 1 - column}), calc(var(--cell) * ${Math.floor(old / level.width) + 1 - row}))` }
        box.animate([start, { transform: 'none', opacity: 1 }], { duration, easing: 'ease-out' })
      }
    }
  }

  const pulse = (magnet: Magnet, blocked: boolean, duration: number, mismatch: Parcel | undefined, staticPulse: boolean) => {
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
