import { isRepelling, isWon, parcels, positionKey, pull } from '../../src/game/logic/game.ts'
import type { Board, Magnet, Parcel, State } from '../../src/game/logic/game.ts'
import { random } from './random.ts'
import { solve } from './solve.ts'

export const simulations = 200
export const trivialWins = 100
const greedySeed = 1000

type Move = { magnet: Magnet; before: State; after: State }

function movesFrom(board: Board, state: State): Move[] {
  return board.magnets
    .map((magnet) => ({ magnet, before: state, after: pull(board, state, magnet) }))
    .filter(({ before, after }) => after !== before)
}

function delivers({ before, after }: Move): boolean {
  return parcels.some((parcel) => before[parcel] >= 0 && after[parcel] === -1)
}

function entersDockLane(board: Board, { before, after }: Move): boolean {
  return board.magnets.some(({ parcel, lane }) =>
    parcel !== undefined && after[parcel] >= 0 && lane.includes(after[parcel]) && !lane.includes(before[parcel]))
}

function movedParcels({ before, after }: Move): Parcel[] {
  return parcels.filter((parcel) => before[parcel] !== after[parcel])
}

function stopsAgainstParcels(move: Move) {
  const { magnet, before, after } = move
  const lane = isRepelling(before, magnet) ? [...magnet.lane].reverse() : magnet.lane
  return movedParcels(move).flatMap((stopped) => {
    const position = lane.indexOf(after[stopped])
    const stopper = position > 0 ? parcels.find((parcel) => after[parcel] === lane[position - 1]) : undefined
    return stopper === undefined ? [] : [{ stopped, stopper }]
  })
}

// Replays the rest of a solution with the stopper taken off the board. The stop matters when the
// stopped parcel then never reaches its dock.
function needsStopper(board: Board, route: readonly Move[]): boolean {
  return route.some((move, index) => stopsAgainstParcels(move).some(({ stopped, stopper }) => {
    let state: State = { ...move.before, [stopper]: -1 }
    for (const { magnet } of route.slice(index)) state = pull(board, state, magnet)
    return state[stopped] !== -1
  }))
}

// The player of the decision log: delivers, then enters a dock lane, otherwise moves at random,
// and does not step straight back while another move exists.
function greedyWins(board: Board, minimum: number, distances: ReadonlyMap<string, number>): number {
  const known = new Map<string, Array<{ key: string; rank: number; after: State }>>()
  const options = (state: State, key: string) => {
    const cached = known.get(key)
    if (cached) return cached
    const ranked = movesFrom(board, state).map((move) => ({
      key: positionKey(move.after),
      rank: delivers(move) ? 2 : entersDockLane(board, move) ? 1 : 0,
      after: move.after,
    }))
    known.set(key, ranked)
    return ranked
  }

  let wins = 0
  for (let simulation = 1; simulation <= simulations; simulation++) {
    const draw = random(greedySeed, simulation)
    let state = board.initial
    let key = positionKey(state)
    let previous: string | undefined
    for (let move = 1; move <= 3 * minimum; move++) {
      const all = options(state, key)
      const onward = all.filter((option) => option.key !== previous)
      const open = onward.length > 0 ? onward : all
      const best = Math.max(...open.map(({ rank }) => rank))
      const favourites = open.filter(({ rank }) => rank === best)
      const chosen = favourites[draw(favourites.length)]
      previous = key
      state = chosen.after
      key = chosen.key
      if (isWon(state)) {
        wins++
        break
      }
      if (!distances.has(key)) break
    }
  }
  return wins
}

export type Difficulty = {
  parcels: number
  minimum: number
  shortestSolutions: number
  stopper: boolean
  wrongMoves: number
  toggleWrongMoves: number
  usedMagnets: number
  sharedMoves: number
  greedyWins: number
  score: number
}

export function difficultyOf(board: Board): Difficulty {
  const { minimum, shortestSolutions, winning } = solve(board)
  const distance = (state: State) => winning.get(positionKey(state))

  const used = new Set<string>()
  let wrongMoves = 0
  let toggleWrongMoves = 0
  let layer = [board.initial]
  for (let left = minimum; left > 0; left--) {
    const next = new Map<string, State>()
    for (const state of layer) {
      for (const move of movesFrom(board, state)) {
        const remaining = distance(move.after)
        if (remaining === left - 1) {
          next.set(positionKey(move.after), move.after)
          used.add(move.magnet.id)
        }
        if (remaining === undefined && (delivers(move) || entersDockLane(board, move))) {
          wrongMoves++
          if (move.magnet.toggle !== undefined) toggleWrongMoves++
        }
      }
    }
    layer = [...next.values()]
  }

  let allNeedStopper = true
  let sharedMoves = 0
  function walk(state: State, route: Move[]) {
    if (isWon(state)) {
      allNeedStopper &&= needsStopper(board, route)
      sharedMoves = Math.max(sharedMoves, route.filter((move) => movedParcels(move).length > 1).length)
      return
    }
    for (const move of movesFrom(board, state)) {
      if (distance(move.after) === minimum - route.length - 1) walk(move.after, [...route, move])
    }
  }
  walk(board.initial, [])

  const wins = greedyWins(board, minimum, winning)
  const count = parcels.filter((parcel) => board.initial[parcel] >= 0).length
  const score = minimum + count + 4 * (1 - wins / simulations) + Math.min(wrongMoves, 8) / 2 +
    (allNeedStopper ? 2 : 0) + Math.min(sharedMoves, 4) / 2 - Math.log2(shortestSolutions) / 2
  return {
    parcels: count, minimum, shortestSolutions, stopper: allNeedStopper, wrongMoves, toggleWrongMoves,
    usedMagnets: used.size, sharedMoves, greedyWins: wins, score: Math.round(score * 10) / 10,
  }
}

export function isTrivial(id: number, difficulty: Difficulty): boolean {
  const extra = id < 10 ? 2 : 3
  return difficulty.minimum < difficulty.parcels + extra || difficulty.wrongMoves === 0 ||
    difficulty.greedyWins >= trivialWins
}
