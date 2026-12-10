import { isDeepStrictEqual } from 'node:util'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import { parcels } from '../../src/game/logic/game.ts'
import type { Board } from '../../src/game/logic/game.ts'
import { parseBoard } from '../../src/levels/boards.ts'
import type { World } from './campaign.ts'
import { difficultyOf, isTrivial } from './difficulty.ts'
import type { Difficulty } from './difficulty.ts'
import { random } from './random.ts'
import { shortestRoute, solve } from './solve.ts'

export type Layout = { grid: string[]; docks: string[] }
export type Element = 'crate' | 'toggle' | 'gate'
export type Candidate = Layout & { attempt: number; difficulty: Difficulty }

const maxShortestSolutions = 12
const maxUnusedMagnets = 3

function shuffle<Value>(values: Value[], draw: ReturnType<typeof random>) {
  for (let index = values.length - 1; index > 0; index--) {
    const other = draw(index + 1)
    const value = values[index]
    values[index] = values[other]
    values[other] = value
  }
}

// One attempt of a world is drawn from its own stream, so a level can be traced back to its attempt.
export function drawLayout(world: World, attempt: number): Layout {
  const draw = random(world.seed, attempt)
  const width = world.minimumWidth + draw(5 - world.minimumWidth + 1)
  const height = world.minimumHeight + draw(4 - world.minimumHeight + 1)
  const parcelCount = 2 + draw(2)
  const magnetCount = Math.min(parcelCount + 2 + draw(4), 9)
  const wallCount = 1 + draw(5)
  const elements = world.elements[draw(world.elements.length)]
  const toggleCount = elements.includes('toggle') ? 1 + Number(draw(4) === 0) : 0
  const slots = ['N', 'E', 'S', 'W'].flatMap((side, index) =>
    Array.from({ length: index % 2 === 0 ? width : height }, (_, offset) => side + (offset + 1)),
  )
  const indexes = Array.from({ length: width * height }, (_, index) => index)
  shuffle(slots, draw)
  shuffle(indexes, draw)
  // A toggle magnet carries pieces into the lanes along its two edges, so a dock there makes it tempting.
  if (toggleCount > 0 && draw(4) > 0) {
    const [firstSide, secondSide, length] = /[NS]/.test(slots[parcelCount]) ? ['W', 'E', height] : ['N', 'S', width]
    const corners = [`${firstSide}1`, `${firstSide}${length}`, `${secondSide}1`, `${secondSide}${length}`]
    const corner = slots.indexOf(corners[draw(4)])
    ;[slots[0], slots[corner]] = [slots[corner], slots[0]]
  }

  const docks = slots.slice(0, magnetCount).map((slot, index) =>
    slot + (index < parcelCount ? parcels[index] : index < parcelCount + toggleCount ? 'T' : ''))

  const pieces = [
    ...parcels.slice(0, parcelCount),
    ...elements.includes('crate') ? ['X'] : [],
    ...elements.includes('gate') ? ['+', 'G'] : [],
  ]
  const cells = Array<string>(width * height).fill('.')
  for (const [index, glyph] of pieces.entries()) cells[indexes[index]] = glyph
  // A wall right in front of a magnet would cut its whole lane off.
  const walls = indexes.slice(pieces.length).filter((cell) => docks.every((dock) => {
    const place = Number(dock[1]) - 1
    switch (dock[0]) {
      case 'N': return cell !== place
      case 'E': return cell !== place * width + width - 1
      case 'S': return cell !== (height - 1) * width + place
      default: return cell !== place * width
    }
  }))
  for (const cell of walls.slice(0, wallCount)) cells[cell] = '#'
  return { grid: Array.from({ length: height }, (_, row) => cells.slice(row * width, (row + 1) * width).join('')), docks }
}

function rotateClockwise(matrix: readonly string[]) {
  return Array.from({ length: matrix[0].length }, (_, column) =>
    matrix.map((row) => row[column]).reverse().join(''),
  )
}

function normalized(matrix: readonly string[]) {
  const symbols = new Map<string, string>()
  const cells = matrix.join('/').replace(/[abcABC]/g, (glyph) => {
    const parcel = glyph.toUpperCase()
    if (!symbols.has(parcel)) symbols.set(parcel, parcels[symbols.size])
    const renamed = symbols.get(parcel)!
    return glyph === parcel ? renamed : renamed.toLowerCase()
  })
  return cells
}

export function layoutKey({ grid, docks }: Layout) {
  const width = grid[0].length
  const height = grid.length
  const ring = [
    Array<string>(width + 2).fill('.'),
    ...grid.map((row) => [...`.${row}.`]),
    Array<string>(width + 2).fill('.'),
  ]
  // Keeping the docks in the outer ring applies the same transform to them and the board.
  // Grid glyphs X, + and G keep their place; a dock becomes its lowercase parcel, t for a toggle or m.
  for (const dock of docks) {
    const index = Number(dock[1])
    const glyph = dock[2]?.toLowerCase() ?? 'm'
    switch (dock[0]) {
      case 'N': ring[0][index] = glyph; break
      case 'E': ring[index][width + 1] = glyph; break
      case 'S': ring[height + 1][index] = glyph; break
      case 'W': ring[index][0] = glyph; break
    }
  }

  const orientations = []
  let matrix = ring.map((row) => row.join(''))
  for (let angle = 0; angle < 4; angle++) {
    orientations.push(normalized(matrix), normalized(matrix.map((row) => [...row].reverse().join(''))))
    matrix = rotateClockwise(matrix)
  }
  return orientations.sort()[0]
}

export function elementsOf({ grid, docks }: Layout): Element[] {
  const cells = grid.join('')
  return [
    ...cells.includes('X') ? ['crate' as const] : [],
    ...docks.some((dock) => dock.endsWith('T')) ? ['toggle' as const] : [],
    ...cells.includes('G') ? ['gate' as const] : [],
  ]
}

function withoutElement({ grid, docks }: Layout, element: Element, toggle?: string): Layout {
  switch (element) {
    case 'crate': return { grid: grid.map((row) => row.replace('X', '.')), docks }
    case 'gate': return { grid: grid.map((row) => row.replace(/[+G]/g, '.')), docks }
    case 'toggle': return {
      grid,
      docks: docks.map((dock) => dock.endsWith('T') && (toggle === undefined || dock === toggle) ? dock.slice(0, 2) : dock),
    }
  }
}

// One variant per element type, and with two toggle magnets also one variant for each of them alone.
export function elementVariants(layout: Layout) {
  const toggles = layout.docks.filter((dock) => dock.endsWith('T'))
  return elementsOf(layout).flatMap((element) => [
    { element, layout: withoutElement(layout, element) },
    ...element === 'toggle' && toggles.length > 1
      ? toggles.map((toggle) => ({ element, layout: withoutElement(layout, element, toggle) }))
      : [],
  ])
}

// Vite turns every key that is a valid identifier into a named export, so the built chunk is
// larger than the JSON source. The candidate is built the same way to measure that chunk.
async function builtTableBytes(table: string) {
  const output = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, rollupOptions: { input: 'entry' } },
    plugins: [{
      name: 'candidate-table',
      resolveId: (id) => id === 'entry' || id === '/table.json' ? id : undefined,
      load: (id) => id === 'entry' ? 'globalThis.table = import("/table.json")' : id === '/table.json' ? table : undefined,
    }],
  })
  const chunks = [output].flat().flatMap((result) => 'output' in result ? result.output : [])
  const chunk = chunks.find((entry) => entry.type === 'chunk' && entry.fileName.startsWith('assets/table-'))
  if (chunk?.type !== 'chunk') throw new Error('Vite did not emit the table chunk')
  return gzipSync(chunk.code).byteLength
}

export async function tableBytes(board: Board) {
  const table = `${JSON.stringify(Object.fromEntries(solve(board).winning))}\n`
  return { source: gzipSync(table).byteLength, build: await builtTableBytes(table) }
}

export function qualifyLayout(layout: Layout, world: World, attempt: number): Candidate | undefined {
  const board = parseBoard(world.first, layout.grid, layout.docks)
  const route = shortestRoute(board, world.maximum)
  if (!route || route.shortestSolutions > maxShortestSolutions) return undefined
  const { minimum } = route
  const parcelCount = parcels.filter((parcel) => board.initial[parcel] >= 0).length
  if (minimum < parcelCount + 2) return undefined
  // A variant that is solved within the same minimum shows that the removed element does not matter.
  for (const variant of elementVariants(layout)) {
    const removed = parseBoard(world.first, variant.layout.grid, variant.layout.docks)
    if (shortestRoute(removed, minimum)?.minimum === minimum) return undefined
  }

  const difficulty = difficultyOf(board)
  if (board.magnets.length - difficulty.usedMagnets > maxUnusedMagnets) return undefined
  // Only the first generated levels may have the smaller minimum, see the campaign selection.
  if (isTrivial(world.first, difficulty)) return undefined
  // Walls that change neither the solution nor the traps would only clutter the board.
  const withoutWalls = { ...board, walls: new Set<number>() }
  if (shortestRoute(withoutWalls, minimum) && isDeepStrictEqual(difficultyOf(withoutWalls), difficulty)) return undefined
  return { ...layout, attempt, difficulty }
}

export function worldCandidates(world: World, from: number, to: number): Candidate[] {
  const candidates = []
  for (let attempt = from; attempt <= to; attempt++) {
    const candidate = qualifyLayout(drawLayout(world, attempt), world, attempt)
    if (candidate) candidates.push(candidate)
  }
  return candidates
}
