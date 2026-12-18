import { isGateOpen, isRepelling, pull } from '../logic/game.ts'
import type { Level, Magnet, Parcel, Side, State } from '../logic/game.ts'
import type { MessageKey } from '../../i18n/index.ts'

export type Copy = (key: MessageKey, values?: Record<string, string | number>) => string
export type TutorialFeature = 'crate' | 'toggle' | 'switch' | 'gate'
// The picture paths live in the one look map; the caller binds the equipped skins and hands in the files.
export type BoardLook = {
  board: string
  parcel: (parcel: Parcel) => string
  dock: (parcel: Parcel, side: Side) => string
  holder: (side: Side, down: boolean) => string
  crate: string
  wall: string
  switch: string
  gate: (open: boolean) => string
}
export type BoardOptions = {
  look: BoardLook
  // A portrait screen shows the board mirrored along its diagonal; this is only the display.
  flipped: boolean
}

const parcels = ['A', 'B', 'C'] as const
type Piece = Parcel | 'crate'
const sides: Record<Side, MessageKey> = { N: 'north', E: 'east', S: 'south', W: 'west' }
// Only the color pairs a parcel with its dock, so the screen reader names the color, not the letter.
const dockNames: Record<Parcel, MessageKey> = { A: 'dockA', B: 'dockB', C: 'dockC' }
const parcelNames: Record<Parcel, MessageKey> = { A: 'parcelA', B: 'parcelB', C: 'parcelC' }
const opposite: Record<Side, Side> = { N: 'S', E: 'W', S: 'N', W: 'E' }
const turned: Record<Side, Side> = { N: 'W', W: 'N', E: 'S', S: 'E' }
const directions: Record<Side, [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }
const arrowPaths: Record<Side, string> = {
  N: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  S: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  W: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  E: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
}
const chevronPaths: Record<Side, string> = {
  N: '<path d="m5.5 15 6.5-6 6.5 6"/>',
  S: '<path d="m5.5 9 6.5 6 6.5-6"/>',
  W: '<path d="m15 5.5-6 6.5 6 6.5"/>',
  E: '<path d="m9 5.5 6 6.5-6 6.5"/>',
}
const handPaths = '<path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15V4a2 2 0 1 1 4 0v5.5a2 2 0 0 1 3.6-.9 2 2 0 0 1 3.4 1.4z"/><path d="M11 9.5V11M14.5 9.5V11M18 10v1"/>'
const svgNamespace = 'http://www.w3.org/2000/svg'

const icon = (paths: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`

function hand() {
  const element = document.createElement('span')
  element.className = 'hand'
  element.setAttribute('aria-hidden', 'true')
  element.innerHTML = icon(handPaths)
  return element
}

function sprite(source: string, className: string) {
  const image = document.createElement('img')
  image.className = className
  image.src = source
  image.alt = ''
  image.draggable = false
  return image
}

function spot(element: HTMLElement, column: number, row: number) {
  element.style.setProperty('--column', String(column))
  element.style.setProperty('--row', String(row))
}

const everySide: readonly Side[] = ['N', 'E', 'S', 'W']

// The pictures a level needs before it shows, only of what stands on it and as this orientation turns it,
// and all the others a board can ask for, to be fetched while it is played.
export function boardPictures(level: Level, look: BoardLook, flipped: boolean) {
  const side = (magnet: Magnet) => flipped ? turned[magnet.side] : magnet.side
  const first = [...new Set([
    look.board,
    ...parcels.filter((parcel) => level.initial[parcel] >= 0).map(look.parcel),
    ...level.magnets.map((magnet) => magnet.parcel ? look.dock(magnet.parcel, side(magnet)) : look.holder(side(magnet), false)),
    ...level.walls.size > 0 ? [look.wall] : [],
    ...level.initial.crate === undefined ? [] : [look.crate],
    ...level.gate ? [look.switch, look.gate(true), look.gate(false)] : [],
  ])]
  const all = [
    ...everySide.flatMap((edge) => [look.holder(edge, true), look.holder(edge, false), ...parcels.map((parcel) => look.dock(parcel, edge))]),
    ...parcels.map(look.parcel), look.wall, look.crate, look.switch, look.gate(true), look.gate(false),
  ]
  return { first, later: all.filter((picture) => !first.includes(picture)) }
}

// Loads and decodes pictures; resolves with the ones that failed or took too long, so the caller decides what can do without them.
export async function loadPictures(sources: readonly string[], timeoutMs: number) {
  const results = await Promise.allSettled(sources.map(async (source) => {
    const image = new Image()
    image.src = source
    let timer: number | undefined
    // A hidden tab may put the decoding off or refuse it; a picture that has arrived counts all the same.
    const timeout = new Promise<void>((resolve, reject) => {
      timer = window.setTimeout(() => image.naturalWidth > 0 ? resolve() : reject(new Error(`${source} timed out`)), timeoutMs)
    })
    const decoded = image.decode().catch((error: unknown) => {
      if (image.naturalWidth === 0) throw error
    })
    await Promise.race([decoded, timeout]).finally(() => window.clearTimeout(timer))
  }))
  return sources.filter((_, index) => results[index].status === 'rejected')
}

// The board is drawn from the top left corner of its first cell; the frame, docks and magnets reach outside it.
// The cell size comes from the `--cell` property of the element or its parent.
export function createBoard(level: Level, activate: (magnet: Magnet) => void, { look, flipped }: BoardOptions) {
  const columns = flipped ? level.height : level.width
  const rows = flipped ? level.width : level.height
  const shown = (side: Side) => flipped ? turned[side] : side
  // Display column and row of a logic cell, from zero.
  const cellPosition = (index: number): [number, number] => {
    const column = index % level.width
    const row = Math.floor(index / level.width)
    return flipped ? [row, column] : [column, row]
  }
  // The cell next to the magnet, where its lane starts.
  const mouth = (magnet: Magnet) => cellPosition(magnet.lane[0])

  const element = document.createElement('div')
  element.className = 'board'
  element.setAttribute('role', 'group')
  element.setAttribute('aria-describedby', 'board-layout')
  element.dataset.flipped = String(flipped)
  element.style.setProperty('--columns', String(columns))
  element.style.setProperty('--rows', String(rows))
  // The property is read in the stylesheet, so the path must not be relative to the built CSS file.
  element.style.setProperty('--img-board', `url(${new URL(look.board, document.baseURI).href})`)
  const layout = document.createElement('p')
  layout.id = 'board-layout'
  layout.className = 'sr-only'
  const frame = document.createElement('div')
  frame.className = 'board-glass'
  frame.setAttribute('aria-hidden', 'true')
  const gleam = document.createElement('div')
  gleam.className = 'board-flash'
  gleam.setAttribute('aria-hidden', 'true')
  element.append(layout, frame, gleam)

  const cells = Array.from({ length: level.width * level.height }, (_, index) => {
    const cell = document.createElement('div')
    cell.className = 'cell'
    const [column, row] = cellPosition(index)
    spot(cell, column, row)
    cell.setAttribute('aria-hidden', 'true')
    if (level.walls.has(index)) {
      cell.classList.add('wall')
      cell.style.zIndex = String(10 + row * 10)
      cell.append(sprite(look.wall, 'sprite'))
    }
    if (level.gate?.switch === index) {
      cell.classList.add('switch')
      cell.style.zIndex = '2'
      cell.append(sprite(look.switch, 'sprite'))
    }
    if (level.gate?.cell === index) {
      cell.classList.add('gate')
      cell.dataset.open = 'false'
      cell.append(sprite(look.gate(false), 'sprite closed'), sprite(look.gate(true), 'sprite opened'))
    }
    element.append(cell)
    return cell
  })

  const lanes = new Map<Magnet, HTMLDivElement>()
  const route = document.createElementNS(svgNamespace, 'svg')
  route.setAttribute('class', 'route')
  route.setAttribute('aria-hidden', 'true')
  route.setAttribute('viewBox', `0 0 ${columns} ${rows}`)
  element.append(route)

  const magnets = new Map<Magnet, HTMLButtonElement>()
  const glows = new Map<Magnet, HTMLElement>()
  const pressedPictures = new Map<HTMLImageElement, string>()
  // The magnets under the pointer or with the keyboard focus, the latest last, and the one whose pull is riding now.
  const pointed = new Set<Magnet>()
  let riding: Magnet | undefined
  const drawLit = (state: State) => {
    for (const [magnet, lane] of lanes) lane.classList.toggle('on', magnet === riding || pointed.has(magnet))
    const shownMagnet = riding ?? [...pointed].at(-1)
    if (shownMagnet) drawRoute(shownMagnet, state)
    else route.replaceChildren()
  }
  const clockwise = [...level.magnets].sort((first, second) => {
    const order = 'NESW'.indexOf(shown(first.side)) - 'NESW'.indexOf(shown(second.side))
    return order || (shown(first.side) === 'S' || shown(first.side) === 'W' ? -1 : 1) * (first.index - second.index)
  })
  for (const magnet of clockwise) {
    const side = shown(magnet.side)
    const horizontal = side === 'E' || side === 'W'
    const [mouthColumn, mouthRow] = mouth(magnet)
    const lane = document.createElement('div')
    lane.className = 'lane'
    lane.dataset.side = side
    lane.setAttribute('aria-hidden', 'true')
    spot(lane, horizontal ? 0 : mouthColumn, horizontal ? mouthRow : 0)
    if (magnet.parcel) lane.dataset.parcel = magnet.parcel
    element.append(lane)
    lanes.set(magnet, lane)

    const button = document.createElement('button')
    button.type = 'button'
    button.className = magnet.toggle === undefined ? 'magnet' : 'magnet toggle'
    button.dataset.magnet = magnet.id
    button.dataset.side = side
    spot(button, horizontal ? 0 : mouthColumn, horizontal ? mouthRow : 0)
    if (magnet.parcel) {
      button.classList.add('dock')
      button.dataset.parcel = magnet.parcel
      const glow = document.createElement('div')
      glow.className = 'dock-glow'
      glow.setAttribute('aria-hidden', 'true')
      // The middle of the dock picture, 0.82 cells from the middle of the cell before it.
      const [dx, dy] = directions[side]
      spot(glow, mouthColumn + dx * 0.82, mouthRow + dy * 0.82)
      glow.dataset.parcel = magnet.parcel
      element.append(glow)
      glows.set(magnet, glow)
      button.append(sprite(look.dock(magnet.parcel, side), 'sprite'))
    } else {
      const pressed = document.createElement('img')
      pressed.className = 'sprite down'
      pressed.alt = ''
      pressed.draggable = false
      pressedPictures.set(pressed, look.holder(side, true))
      button.append(sprite(look.holder(side, false), 'sprite'), pressed)
    }
    const arrow = document.createElement('span')
    arrow.className = 'magnet-arrow'
    arrow.setAttribute('aria-hidden', 'true')
    if (magnet.toggle === undefined) {
      arrow.innerHTML = icon(magnet.parcel ? chevronPaths[side] : arrowPaths[side])
    } else {
      // Both directions are drawn; the polarity picks the one the magnet works toward now.
      const face = (way: 'pull' | 'push', edge: Side) =>
        `<b data-way="${way}">${icon(arrowPaths[edge])}<span class="lit">${icon(arrowPaths[edge])}</span></b>`
      arrow.innerHTML = face('pull', side) + face('push', opposite[side])
    }
    button.append(arrow)
    const light = (on: boolean) => () => {
      pointed.delete(magnet)
      if (on) pointed.add(magnet)
      // The lane and the dots of a pull stay lit until its pieces stand.
      if (!riding) drawLit(current)
    }
    button.addEventListener('pointerenter', light(true))
    // Focus given by the game or a click does not light the lane; only keyboard focus does.
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) light(true)() })
    button.addEventListener('pointerleave', light(false))
    button.addEventListener('blur', light(false))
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
    const box = document.createElement('div')
    box.className = 'parcel'
    box.dataset.parcel = parcel
    box.setAttribute('aria-hidden', 'true')
    if (level.initial[parcel] >= 0) box.append(sprite(look.parcel(parcel), 'sprite'))
    element.append(box)
    return [parcel, box] as const
  })) as Record<Parcel, HTMLDivElement>
  let crate: HTMLDivElement | undefined
  if (level.initial.crate !== undefined) {
    crate = document.createElement('div')
    crate.className = 'crate'
    crate.setAttribute('aria-hidden', 'true')
    crate.append(sprite(look.crate, 'sprite'))
    element.append(crate)
  }
  const pieces: [Piece, HTMLDivElement][] = parcels.map((parcel) => [parcel, boxes[parcel]])
  if (crate) pieces.push(['crate', crate])

  let current: State = level.initial
  const center = (index: number): [number, number] => {
    const [column, row] = cellPosition(index)
    return [column + 0.5, row + 0.5]
  }
  // The dotted ride: where each piece in the lane would stop, or that it leaves through the dock.
  const drawRoute = (magnet: Magnet, state: State) => {
    const next = pull(level, state, magnet)
    const [dx, dy] = directions[isRepelling(state, magnet) ? opposite[shown(magnet.side)] : shown(magnet.side)]
    const marks: SVGElement[] = []
    for (const [piece] of pieces) {
      const from = state[piece]
      const to = next[piece]
      if (from === undefined || from < 0 || to === undefined || to === from) continue
      const color = piece === 'crate' ? 'var(--x)' : `var(--${piece.toLowerCase()})`
      const start = center(from)
      const exits = to < 0
      const end = center(exits ? magnet.lane[0] : to)
      const stop: [number, number] = exits ? [end[0] + dx * 0.42, end[1] + dy * 0.42] : end
      const length = Math.abs(stop[0] - start[0]) + Math.abs(stop[1] - start[1])
      for (let along = 0.54; along < length - 0.14; along += 0.2) {
        const dot = document.createElementNS(svgNamespace, 'circle')
        dot.setAttribute('class', 'dot')
        dot.setAttribute('cx', String(start[0] + dx * along))
        dot.setAttribute('cy', String(start[1] + dy * along))
        dot.setAttribute('r', '0.048')
        dot.style.setProperty('fill', color)
        marks.push(dot)
      }
      const reach = 0.17
      const head = document.createElementNS(svgNamespace, 'path')
      head.setAttribute('class', 'head')
      head.setAttribute('d', `M${stop[0] + dx * reach} ${stop[1] + dy * reach}L${stop[0] - dx * reach * 0.7 - dy * reach} ${stop[1] - dy * reach * 0.7 - dx * reach}L${stop[0] - dx * reach * 0.7 + dy * reach} ${stop[1] - dy * reach * 0.7 + dx * reach}Z`)
      head.style.setProperty('fill', color)
      marks.push(head)
      if (!exits) {
        const target = document.createElementNS(svgNamespace, 'rect')
        target.setAttribute('class', 'target')
        target.setAttribute('x', String(end[0] - 0.41))
        target.setAttribute('y', String(end[1] - 0.41))
        target.setAttribute('width', '0.82')
        target.setAttribute('height', '0.82')
        target.setAttribute('rx', '0.2')
        target.style.setProperty('stroke', color)
        marks.push(target)
      }
    }
    route.replaceChildren(...marks)
  }

  const magnetLabel = (copy: Copy, magnet: Magnet, state: State) => {
    const values = { side: copy(sides[shown(magnet.side)]), index: magnet.index + 1 }
    if (magnet.parcel) return copy('dock', { ...values, dock: copy(dockNames[magnet.parcel]) })
    if (magnet.toggle === undefined) return copy('magnet', values)
    return copy(isRepelling(state, magnet) ? 'toggleMagnetPushing' : 'toggleMagnetPulling', values)
  }

  const describe = (copy: Copy, state: State) => {
    current = state
    const at = (index: number) => {
      const [column, row] = cellPosition(index)
      return { column: column + 1, row: row + 1 }
    }
    element.setAttribute('aria-label', copy('board'))
    layout.textContent = [
      copy('boardSize', { columns, rows }),
      ...Array.from(level.walls, (index) => copy('wallPosition', at(index))),
      ...level.gate ? [copy('switchPosition', at(level.gate.switch)), copy('gatePosition', at(level.gate.cell))] : [],
    ].join(' ')
    for (const [magnet, button] of magnets) {
      button.setAttribute('aria-label', magnetLabel(copy, magnet, state))
      button.classList.toggle('fulfilled', Boolean(magnet.parcel && state[magnet.parcel] < 0))
    }
    return [
      ...parcels.filter((parcel) => state[parcel] >= 0).map((parcel) => copy('parcelPosition', { parcel: copy(parcelNames[parcel]), ...at(state[parcel]) })),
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
  let knock: Animation | undefined
  // A delivery throws a spray of glass chips in the parcel's colour out of the dock; transform and opacity only (FEEL.md).
  const burst = (parcel: Parcel, column: number, row: number, dx: number, dy: number, delay: number) => {
    for (let chip = 0; chip < 10; chip++) {
      const spark = document.createElement('i')
      spark.className = 'spark'
      spark.dataset.parcel = parcel
      spark.setAttribute('aria-hidden', 'true')
      spark.style.left = `calc(var(--cell) * ${column + 0.5})`
      spark.style.top = `calc(var(--cell) * ${row + 0.5})`
      // Spread over a half circle that opens back into the board, away from the dock.
      const angle = Math.atan2(-dy, -dx) + (chip / 9 - 0.5) * Math.PI * 1.1
      const reach = 0.55 + (chip % 3) * 0.22
      const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach]
      const flight = spark.animate([
        { transform: 'translate(-50%, -50%) scale(.4) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + var(--cell) * ${x}), calc(-50% + var(--cell) * ${y})) scale(1) rotate(${90 + chip * 25}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + var(--cell) * ${x * 1.25}), calc(-50% + var(--cell) * ${y * 1.25 + 0.15})) scale(.2) rotate(${140 + chip * 25}deg)`, opacity: 0 },
      ], { delay, duration: 560, easing: 'cubic-bezier(.22, .8, .26, 1)', fill: 'backwards' })
      flight.onfinish = () => spark.remove()
      flight.oncancel = () => spark.remove()
      element.append(spark)
    }
  }
  // A one-cell step takes 135 ms; each further cell adds 45 ms.
  const rideTime = (cells: number) => 90 + 45 * cells
  // A turn is a ride: every piece leaves at once on its own stretch, the last one to stop frees the input.
  // `motion` is 'ride' for a pull, or the milliseconds of a plain glide for undo and restart; nothing shows the state at once.
  // Returns how long the board is busy and, when a piece enters a dock, when that happens.
  const show = (state: State, previous?: State, magnet?: Magnet, motion?: 'ride' | number) => {
    const turn = ++revision
    current = state
    if (previous && !magnet) cancelDockAfterglows()
    knock?.cancel()
    let busy = 0
    const rides: Animation[] = []
    let landing: { time: number; dx: number; dy: number } | undefined
    let docked: number | undefined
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
      if (next < 0 && (old < 0 || !magnet || !motion)) continue
      const [column, row] = cellPosition(next < 0 ? old : next)
      spot(box, column, row)
      // A lower row covers a higher one, as the pieces have height; a moving piece takes its target row at once.
      box.style.zIndex = String(11 + (next < 0 && magnet ? mouth(magnet)[1] : row) * 10)
      if (!motion || next === old) continue
      const [oldColumn, oldRow] = old < 0 ? [column, row] : cellPosition(old)
      if (motion !== 'ride') {
        const from = old < 0 ? { transform: 'scale(.5)', opacity: 0 } : { transform: `translate(calc(var(--cell) * ${oldColumn - column}), calc(var(--cell) * ${oldRow - row}))` }
        rides.push(box.animate([from, { transform: 'none', opacity: 1 }], { duration: motion, easing: 'ease-out' }))
        busy = Math.max(busy, motion)
        continue
      }
      if (next < 0 && magnet) {
        const [dx, dy] = directions[shown(magnet.side)]
        const [mouthColumn, mouthRow] = mouth(magnet)
        const ride = rideTime(Math.abs(mouthColumn - column) + Math.abs(mouthRow - row))
        box.hidden = false
        // The parcel does not slow down: it passes the holder by 0.8 cells, shrinking, and vanishes into the dock.
        const delivery = box.animate([
          { transform: 'translate(0, 0)', opacity: 1 },
          { transform: `translate(calc(var(--cell) * ${mouthColumn - column}), calc(var(--cell) * ${mouthRow - row}))`, opacity: 1, offset: ride / (ride + 150) },
          { transform: `translate(calc(var(--cell) * ${mouthColumn - column + dx * 0.8}), calc(var(--cell) * ${mouthRow - row + dy * 0.8})) scale(.8)`, opacity: 0 },
        ], { duration: ride + 150, easing: 'cubic-bezier(.5, 0, .5, 1)', fill: 'forwards' })
        rides.push(delivery)
        const afterglow = glows.get(magnet)?.animate([{ transform: 'scale(1.5)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { delay: ride * 0.7, duration: 600, easing: 'cubic-bezier(.22, .8, .26, 1)' })
        if (afterglow) {
          dockAfterglows.add(afterglow)
          const forgetAfterglow = () => dockAfterglows.delete(afterglow)
          afterglow.onfinish = forgetAfterglow
          afterglow.oncancel = forgetAfterglow
          delivery.oncancel = () => afterglow.cancel()
        }
        delivery.onfinish = () => {
          if (revision === turn && delivery.playState === 'finished') box.hidden = true
          delivery.oncancel = null
          delivery.cancel()
        }
        // The last delivery wins the level: the board then stands still under the white flash (FEEL.md), so no chips.
        if (!parcels.every((parcel) => (state[parcel] ?? -1) < 0)) burst(piece as Parcel, mouthColumn + dx * 0.85, mouthRow + dy * 0.85, dx, dy, ride * 0.7)
        busy = Math.max(busy, ride + 150)
        docked = ride * 0.7
      } else if (old < 0) {
        rides.push(box.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 120, easing: 'ease-out' }))
        busy = Math.max(busy, 120)
      } else {
        const cellsRidden = Math.abs(oldColumn - column) + Math.abs(oldRow - row)
        const ride = rideTime(cellsRidden)
        const [dx, dy] = [Math.sign(column - oldColumn), Math.sign(row - oldRow)]
        const at = (share: number, back = 0) => `translate(calc(var(--cell) * ${oldColumn - column + (column - oldColumn) * share - dx * back}), calc(var(--cell) * ${oldRow - row + (row - oldRow) * share - dy * back}))`
        // Arrival: a rebound by 6 % of a cell and the settle, 60 ms after the ride.
        const total = ride + 60
        rides.push(box.animate([
          { transform: at(0), easing: 'cubic-bezier(.45, 0, .7, .8)' },
          { transform: at(1), offset: ride / total, easing: 'ease-out' },
          { transform: at(1, 0.06), offset: (ride + 30) / total, easing: 'ease-in-out' },
          { transform: at(1) },
        ], { duration: total }))
        busy = Math.max(busy, total)
        if (!landing || ride > landing.time) landing = { time: ride, dx, dy }
      }
    }
    // One knock a turn, with the last piece to land.
    knock = landing && element.animate(
      [{ transform: 'none' }, { transform: `translate(${landing.dx * 2}px, ${landing.dy * 2}px)`, offset: 0.3 }, { transform: 'none' }],
      { delay: landing.time, duration: 200, easing: 'ease-out' },
    )
    // The gate and the rockers switch once the pieces stand.
    const showSwitches = () => {
      if (level.gate) cells[level.gate.cell].dataset.open = String(isGateOpen(level, state))
      for (const [candidate, button] of magnets) {
        if (candidate.toggle !== undefined) button.dataset.polarity = isRepelling(state, candidate) ? 'push' : 'pull'
      }
    }
    // The dots of a pull stay under its ride, an undo shows none; once the pieces stand, they lead where the next pull does.
    riding = busy > 0 ? magnet : undefined
    if (riding && previous) drawLit(previous)
    else if (busy > 0) route.replaceChildren()
    const stand = () => {
      riding = undefined
      showSwitches()
      drawLit(state)
    }
    if (busy === 0) stand()
    // An animation starts with the first frame drawn, which a slow device draws late, so a timer would end before the ride does.
    else void Promise.allSettled(rides.map((ride) => ride.finished)).then(() => { if (revision === turn) stand() })
    return { busy, docked }
  }

  // The white flash over the standing board at the win.
  const flash = (duration: number) => {
    gleam.animate([{ opacity: 0 }, { opacity: 0.55, offset: 0.35 }, { opacity: 0 }], { duration, easing: 'cubic-bezier(.22, .8, .26, 1)' })
  }

  const pulse = (magnet: Magnet, blocked: boolean, duration: number, mismatch: Parcel | undefined, staticPulse: boolean) => {
    if (blocked && !staticPulse) {
      magnets.get(magnet)?.animate([
        { translate: '0 0' }, { translate: '-4px 0' }, { translate: '4px 0' }, { translate: '-3px 0' }, { translate: '2px 0' }, { translate: '0 0' },
      ], { duration: 240, easing: 'ease-out' })
    }
    // With reduced motion a blocked magnet shows a plain outline instead of the shake.
    if (blocked && staticPulse) {
      const button = magnets.get(magnet)
      button?.classList.add('blocked')
      setTimeout(() => button?.classList.remove('blocked'), duration)
    }
    // The strip of a ride stays lit by itself; any other flashes and fades, with reduced motion it steps off.
    if (riding !== magnet) lanes.get(magnet)?.animate([{ opacity: blocked ? 0.5 : 1 }, { opacity: 0 }], { duration, easing: staticPulse ? 'steps(1, end)' : 'ease-out' })
    if (mismatch) {
      boxes[mismatch].classList.add('mismatch')
      setTimeout(() => boxes[mismatch].classList.remove('mismatch'), 100)
    }
  }

  // The lesson marks the magnet to pull next with an outline and a tapping hand, and the elements the board introduces;
  // nothing given clears both.
  const tutorial = (guided?: Magnet, features: readonly TutorialFeature[] = []) => {
    for (const [magnet, button] of magnets) {
      button.classList.toggle('tutorial-magnet', magnet === guided)
      button.classList.toggle('tutorial-feature', magnet.toggle !== undefined && features.includes('toggle'))
      button.querySelector('.hand')?.remove()
      if (magnet === guided) button.append(hand())
    }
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

  // A new level comes in from slightly smaller.
  const arrive = () => {
    element.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.22, .8, .26, 1)' })
  }

  // The pictures of pressed magnets wait until the board is on screen, so they do not weigh on the first download.
  const loadPressed = () => {
    for (const [image, source] of pressedPictures) image.src = source
  }

  return { element, columns, rows, flipped, describe, show, flash, arrive, loadPressed, pulse, tutorial, highlightHint, cancelDockAfterglows, focus: (focusVisible: boolean) => magnets.values().next().value?.focus({ focusVisible }) }
}
