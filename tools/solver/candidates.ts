import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import { parcels, pull } from '../../src/game/logic/game.ts'
import type { Board } from '../../src/game/logic/game.ts'
import { parseBoard } from '../../src/levels/boards.ts'
import { shortestRoute, solve } from './solve.ts'

type Layout = { grid: string[]; docks: string[] }
type Profile = { seed: number; minimum: number; maximum: number; maxSolutions: number }
type Candidate = Layout & {
  attempt: number
  minimum: number
  shortestSolutions: number
  route: string[]
}

const profiles: readonly Profile[] = [
  { seed: 172721, minimum: 12, maximum: 16, maxSolutions: 16 },
  { seed: 172722, minimum: 14, maximum: 19, maxSolutions: 24 },
  { seed: 172723, minimum: 17, maximum: 24, maxSolutions: 32 },
]

function random(seed: number) {
  let state = seed
  return (size: number) => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) % size
  }
}

function shuffle<Value>(values: Value[], draw: ReturnType<typeof random>) {
  for (let index = values.length - 1; index > 0; index--) {
    const other = draw(index + 1)
    const value = values[index]
    values[index] = values[other]
    values[other] = value
  }
}

function drawLayout(draw: ReturnType<typeof random>, firstPhase: boolean): Layout {
  const width = firstPhase ? 4 + draw(2) : 5
  const height = 4
  const magnetCount = 6 + draw(4)
  const wallCount = 1 + draw(firstPhase ? 2 : 3)
  const slots = ['N', 'E', 'S', 'W'].flatMap((side, index) =>
    Array.from({ length: index % 2 === 0 ? width : height }, (_, offset) => side + (offset + 1)),
  )
  const indexes = Array.from({ length: width * height }, (_, index) => index)
  shuffle(slots, draw)
  shuffle(indexes, draw)

  const cells = Array<string>(width * height).fill('.')
  for (const [index, parcel] of parcels.entries()) cells[indexes[index]] = parcel
  for (const index of indexes.slice(3, 3 + wallCount)) cells[index] = '#'
  return {
    grid: Array.from({ length: height }, (_, row) => cells.slice(row * width, (row + 1) * width).join('')),
    docks: slots.slice(0, magnetCount).map((slot, index) => slot + (parcels[index] ?? '')),
  }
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
  // Grid glyphs X, + and G stay as they are; docks become a lowercase parcel, t for a toggle or m.
  for (const dock of docks) {
    const index = Number(dock[1])
    const glyph = dock[2] === 'T' ? 't' : dock[2]?.toLowerCase() ?? 'm'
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

function qualifyLayout(layout: Layout, profile: Profile, attempt: number): Candidate | undefined {
  const board = parseBoard(attempt, layout.grid, layout.docks)
  const effective = board.magnets.filter((magnet) => pull(board, board.initial, magnet) !== board.initial)
  if (effective.length < 2) return undefined

  const route = shortestRoute(board, profile.maximum)
  if (!route || route.minimum < profile.minimum || route.shortestSolutions > profile.maxSolutions) return undefined
  if (!route.moves.some(({ before, after }) =>
    parcels.filter((parcel) => after[parcel] >= 0 && after[parcel] !== before[parcel]).length >= 2,
  )) return undefined

  const withoutWalls = shortestRoute({ ...board, walls: new Set() }, route.minimum)
  if (withoutWalls?.minimum === route.minimum && withoutWalls.shortestSolutions === route.shortestSolutions) return undefined

  return {
    ...layout, attempt, minimum: route.minimum, shortestSolutions: route.shortestSolutions,
    route: route.moves.map(({ magnet }) => magnet.id),
  }
}

function generatePhase(profile: Profile, phase: number, seen: Set<string>, extend = false) {
  const draw = random(profile.seed)
  const accepted: Candidate[] = []
  let attempt = 0
  let qualifying = 0
  let maximums = 0

  function search(limit: number, candidateLimit: number) {
    while (attempt < limit && accepted.length < candidateLimit && (!extend || maximums < 3)) {
      attempt++
      const layout = drawLayout(draw, phase === 0)
      const candidate = qualifyLayout(layout, profile, attempt)
      if (!candidate) continue

      const key = layoutKey(layout)
      if (seen.has(key)) continue
      seen.add(key)
      accepted.push(candidate)
      if (candidate.minimum >= 20) qualifying++
      if (candidate.minimum === 24) maximums++
    }
  }

  search(50_000, 100)
  const originalQualifying = qualifying
  if (extend && phase === profiles.length - 1 && qualifying < 3) {
    search(250_000, Infinity)
    if (qualifying < 3) search(1_000_000, Infinity)
  }
  return { seed: profile.seed, attempts: attempt, originalQualifying, qualifying, accepted }
}

const legacyAttempts = [
  { previousId: 13, attempt: 28_061 },
  { previousId: 15, attempt: 51_188 },
  { previousId: 14, attempt: 234_011 },
]

export function campaignCandidates(base: readonly Layout[]) {
  const seen = new Set(base.map(layoutKey))
  const phases = profiles.map((profile, index) => generatePhase(profile, index, seen))
  const finalProfile = profiles[profiles.length - 1]
  const draw = random(finalProfile.seed)
  let attempt = 0
  const legacy = legacyAttempts.map(({ previousId, attempt: target }) => {
    // Replay the historical draw without solving candidates beyond the standard phase budget.
    while (++attempt < target) drawLayout(draw, false)
    const layout = drawLayout(draw, false)
    const candidate = qualifyLayout(layout, finalProfile, attempt)
    if (!candidate) throw new Error(`Legacy level ${previousId} fails the final phase filters`)
    const recorded = phases[phases.length - 1].accepted.find((entry) => entry.attempt === attempt)
    if (!recorded && seen.has(layoutKey(layout))) throw new Error(`Legacy level ${previousId} is a duplicate`)
    seen.add(layoutKey(layout))
    return { ...candidate, previousId }
  })
  return { phases, legacy }
}

export function selectHardLevels(base: readonly Layout[]) {
  const seen = new Set(base.map(layoutKey))
  const phases = profiles.map((profile, index) => generatePhase(profile, index, seen, true))
  const hardest = phases[phases.length - 1].accepted
    .filter(({ minimum }) => minimum >= 20)
    .sort((first, second) => second.minimum - first.minimum || first.attempt - second.attempt)
    .slice(0, 3)
  if (hardest.length < 3) throw new Error('The generator found fewer than three levels requiring at least 20 moves')
  return {
    phases: phases.map(({ seed, attempts, originalQualifying, qualifying, accepted }) => ({
      seed, attempts, originalQualifying, qualifying, accepted: accepted.length,
    })),
    hardest,
  }
}

// Every distance table must stay within this many bytes gzip, in the source and in the build.
const tableLimit = 100_000

export type Element = 'crate' | 'toggle' | 'gate'
type ElementProfile = Profile & { first: number; elements: readonly Element[] | 'pair'; optionalCrate: boolean }

const elementPairs: readonly (readonly Element[])[] = [['crate', 'toggle'], ['crate', 'gate'], ['toggle', 'gate']]

export const elementProfiles: readonly ElementProfile[] = [
  { first: 42, seed: 410042, elements: ['crate'], optionalCrate: false, minimum: 14, maximum: 22, maxSolutions: 256 },
  { first: 54, seed: 410054, elements: ['toggle'], optionalCrate: true, minimum: 16, maximum: 24, maxSolutions: 256 },
  { first: 66, seed: 410066, elements: ['gate'], optionalCrate: true, minimum: 16, maximum: 24, maxSolutions: 256 },
  { first: 77, seed: 410077, elements: 'pair', optionalCrate: false, minimum: 18, maximum: 26, maxSolutions: 256 },
  { first: 89, seed: 410089, elements: ['crate', 'toggle', 'gate'], optionalCrate: false, minimum: 20, maximum: 28, maxSolutions: 256 },
]

export function elementsOf({ grid, docks }: Layout): Element[] {
  const cells = grid.join('')
  return [
    ...cells.includes('X') ? ['crate' as const] : [],
    ...docks.some((dock) => dock.endsWith('T')) ? ['toggle' as const] : [],
    ...cells.includes('G') ? ['gate' as const] : [],
  ]
}

function drawElements(draw: ReturnType<typeof random>, profile: ElementProfile): readonly Element[] {
  if (profile.elements === 'pair') return elementPairs[draw(3)]
  if (profile.optionalCrate && draw(2) === 1) return [...profile.elements, 'crate']
  return profile.elements
}

function drawElementLayout(draw: ReturnType<typeof random>, profile: ElementProfile): Layout {
  const width = 5
  const height = 4
  const parcelCount = 2 + draw(2)
  const magnetCount = 6 + draw(4)
  const wallCount = 1 + draw(3)
  const elements = drawElements(draw, profile)
  const toggleCount = elements.includes('toggle') ? 1 + draw(2) : 0
  const slots = ['N', 'E', 'S', 'W'].flatMap((side, index) =>
    Array.from({ length: index % 2 === 0 ? width : height }, (_, offset) => side + (offset + 1)),
  )
  const indexes = Array.from({ length: width * height }, (_, index) => index)
  shuffle(slots, draw)
  shuffle(indexes, draw)

  const pieces = [
    ...parcels.slice(0, parcelCount),
    ...elements.includes('crate') ? ['X'] : [],
    ...elements.includes('gate') ? ['+', 'G'] : [],
    ...Array<string>(wallCount).fill('#'),
  ]
  const cells = Array<string>(width * height).fill('.')
  for (const [index, glyph] of pieces.entries()) cells[indexes[index]] = glyph
  return {
    grid: Array.from({ length: height }, (_, row) => cells.slice(row * width, (row + 1) * width).join('')),
    docks: slots.slice(0, magnetCount).map((slot, index) =>
      slot + (index < parcelCount ? parcels[index] : index < parcelCount + toggleCount ? 'T' : '')),
  }
}

// Replays the draw of one phase without solving, so the manifest can be traced back to its attempts.
export function drawnElementLayouts(profile: ElementProfile, attempts: number) {
  const draw = random(profile.seed)
  return Array.from({ length: attempts }, () => drawElementLayout(draw, profile))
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

async function qualifyElementLayout(layout: Layout, profile: ElementProfile, attempt: number) {
  const candidate = qualifyLayout(layout, profile, attempt)
  if (!candidate) return undefined
  // A variant that is solved within the same minimum shows that the removed element does not matter.
  for (const variant of elementVariants(layout)) {
    const board = parseBoard(attempt, variant.layout.grid, variant.layout.docks)
    if (shortestRoute(board, candidate.minimum)?.minimum === candidate.minimum) return undefined
  }
  const bytes = await tableBytes(parseBoard(attempt, layout.grid, layout.docks))
  if (bytes.source > tableLimit || bytes.build > tableLimit) return undefined
  return { ...candidate, elements: elementsOf(layout), tableBytes: bytes }
}

const elementAttempts = 200_000

export async function* elementCandidates(profile: ElementProfile, seen: Set<string>) {
  const draw = random(profile.seed)
  for (let attempt = 1; attempt <= elementAttempts; attempt++) {
    const layout = drawElementLayout(draw, profile)
    const key = layoutKey(layout)
    if (seen.has(key)) continue
    const candidate = await qualifyElementLayout(layout, profile, attempt)
    if (!candidate) continue
    seen.add(key)
    yield candidate
  }
}

export async function elementCampaignCandidates(base: readonly Layout[]) {
  const seen = new Set(base.map(layoutKey))
  const phases = []
  for (const profile of elementProfiles) {
    const accepted = []
    for await (const candidate of elementCandidates(profile, seen)) {
      accepted.push(candidate)
      if (accepted.length === 100) break
    }
    const attempts = accepted.length === 100 ? accepted[99].attempt : elementAttempts
    phases.push({ seed: profile.seed, first: profile.first, attempts, accepted })
  }
  return phases
}
