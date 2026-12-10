import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isWon, positionKey, pull } from '../src/game/logic/game.ts'
import type { DistanceTable, Level, Magnet, State } from '../src/game/logic/game.ts'
import { levels } from '../src/levels/index.ts'
import { shortestRoute } from '../tools/solver/solve.ts'

// The magnet ids of a shortest solution, separated by spaces.
export function solution(id: number) {
  return shortestRoute(levels[id - 1])!.moves.map(({ magnet }) => magnet.id).join(' ')
}

export function distances(level: Level): DistanceTable {
  return JSON.parse(readFileSync(resolve('src/levels/distances', `${level.id}.json`), 'utf8')) as DistanceTable
}

export function solvable(table: DistanceTable, state: State) {
  return !isWon(state) && table[positionKey(state)] !== undefined
}

export function successors(level: Level, state: State) {
  return level.magnets.flatMap((magnet) => {
    const next = pull(level, state, magnet)
    return next === state ? [] : [{ magnet, next }]
  })
}

// Breadth-first over solvable states: the shortest route whose last move reaches a state accepted by `goal`.
export function shortestRouteTo(level: Level, goal: (state: State, previous: State) => boolean): Magnet[] {
  const table = distances(level)
  const queue: { state: State; route: Magnet[] }[] = [{ state: level.initial, route: [] }]
  const seen = new Set([positionKey(level.initial)])
  while (queue.length > 0) {
    const { state, route } = queue.shift()!
    for (const { magnet, next } of successors(level, state)) {
      if (goal(next, state)) return [...route, magnet]
      const key = positionKey(next)
      if (seen.has(key) || !solvable(table, next)) continue
      seen.add(key)
      queue.push({ state: next, route: [...route, magnet] })
    }
  }
  throw new Error(`No route found on level ${level.id}`)
}

export function blockingRoute(level: Level) {
  const table = distances(level)
  return shortestRouteTo(level, (state) => !isWon(state) && table[positionKey(state)] === undefined)
}

export function hintedMagnet(level: Level) {
  const table = distances(level)
  const distance = table[positionKey(level.initial)]!
  return level.magnets.find((magnet) => table[positionKey(pull(level, level.initial, magnet))] === distance - 1)!
}
