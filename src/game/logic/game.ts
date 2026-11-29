export const parcels = ['A', 'B', 'C'] as const
export type Parcel = (typeof parcels)[number]
export type Side = 'N' | 'E' | 'S' | 'W'
export type Positions = Readonly<Record<Parcel, number>>

type Pieces = Record<Parcel, number> & { crate?: number; polarity?: number }
// `crate` and `polarity` are present exactly on boards that have a crate or toggle magnets.
export type State = Readonly<Pieces>

export type Magnet = {
  id: string
  side: Side
  index: number
  parcel?: Parcel
  toggle?: number
  lane: readonly number[]
}

export type Gate = { cell: number; switch: number }

export type Board = {
  id: number
  width: number
  height: number
  walls: ReadonlySet<number>
  gate?: Gate
  magnets: readonly Magnet[]
  initial: State
}

export type Level = Board & { minimum: number }

export type DistanceTable = Readonly<Partial<Record<string, number>>>

const slots = 21

export function positionIndex({ A, B, C, crate = -1, polarity = 0 }: State): number {
  // Each slot represents absence or one of at most twenty cells. Boards without a crate or
  // toggle magnets leave the two leading slots at zero and keep their original indexes.
  return (((polarity * slots + crate + 1) * slots + A + 1) * slots + B + 1) * slots + C + 1
}

export function positionKey(state: State): string {
  return positionIndex(state).toString(36)
}

export function isWon({ A, B, C }: State): boolean {
  return A === -1 && B === -1 && C === -1
}

export function isRepelling(state: State, magnet: Magnet): boolean {
  return magnet.toggle !== undefined && ((state.polarity ?? 0) >> magnet.toggle & 1) === 1
}

function pieceAt(state: State, cell: number) {
  if (state.A === cell) return 'A'
  if (state.B === cell) return 'B'
  if (state.C === cell) return 'C'
  if (state.crate === cell) return 'crate'
  return undefined
}

export function isGateOpen(board: Board, state: State): boolean {
  return board.gate !== undefined && pieceAt(state, board.gate.switch) !== undefined
}

export function pull(board: Board, state: State, magnet: Magnet): State {
  const next: Pieces = { ...state }
  const closedGate = board.gate && !isGateOpen(board, state) ? board.gate.cell : undefined
  // A repelling magnet pushes away from itself, which is a pull from the opposite edge that never delivers.
  const repelling = isRepelling(state, magnet)
  const lane = repelling ? [...magnet.lane].reverse() : magnet.lane
  let moved = false

  for (let offset = 0; offset < lane.length; offset++) {
    const piece = pieceAt(next, lane[offset])
    if (piece === undefined) continue

    if (offset === 0) {
      if (repelling || magnet.parcel !== piece) continue
      next[piece] = -1
    } else {
      const target = lane[offset - 1]
      if (board.walls.has(target) || target === closedGate || pieceAt(next, target) !== undefined) continue
      next[piece] = target
    }
    moved = true
  }

  if (!moved) return state
  if (magnet.toggle !== undefined) next.polarity = (state.polarity ?? 0) ^ 1 << magnet.toggle
  return next
}

export function stars(level: Level, moves: number): number {
  if (moves <= level.minimum) return 3
  if (moves <= level.minimum + 2) return 2
  return 1
}

export function moveLimit(level: Level): number {
  const reserve = level.id <= 5 ? 4 : level.id <= 20 ? 3 : level.id <= 30 ? 2 : 1
  return level.minimum + reserve
}
