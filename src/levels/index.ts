import type { DistanceTable, Level } from '../game/logic/game.ts'
import { boards } from './boards.ts'
import minimums from './minimums.json' with { type: 'json' }

// Hand-made boards that teach: the basics and then the first board with each new element.
export const tutorialLevels: readonly number[] = [1, 2, 3, 4, 5, 21, 41, 61]

export const levels: readonly Level[] = boards.map((board, index) => {
  const minimum = minimums[index]
  if (minimum === undefined) throw new Error(`Missing minimum for level ${board.id}`)
  return { ...board, minimum }
})

export async function loadDistances(level: Level): Promise<DistanceTable> {
  const table: { default: DistanceTable } = await import(`./distances/${level.id}.json`, { with: { type: 'json' } })
  return table.default
}
