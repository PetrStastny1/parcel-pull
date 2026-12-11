import type { Candidate, Element, Layout } from './candidates.ts'
import { elementsOf, layoutKey } from './candidates.ts'
import { isTrivial } from './difficulty.ts'

export type World = {
  first: number
  seed: number
  minimumWidth: number
  minimumHeight: number
  elements: readonly (readonly Element[])[]
  // How many levels of each five have a toggle magnet, and in how many of them it must be a trap.
  toggles: number
  toggleTraps: readonly number[]
  // The largest minimum worth solving for, the minimum of each generated level and how far the score aims above it.
  maximum: number
  minimums: readonly (readonly number[])[]
  scoreAbove: number
}

export const attemptsPerWorld = 4_000_000

export const worlds: readonly World[] = [
  {
    first: 1, seed: 100_000_000, minimumWidth: 4, minimumHeight: 3, elements: [[]],
    toggles: 0, toggleTraps: [0, 0, 0, 0], maximum: 7, scoreAbove: 7.5,
    minimums: [[], [4, 4, 5, 5, 5], [5, 5, 6, 6, 6], [6, 6, 7, 7, 7]],
  },
  {
    first: 21, seed: 200_000_000, minimumWidth: 5, minimumHeight: 4, elements: [['toggle']],
    toggles: 5, toggleTraps: [1, 3, 3, 3], maximum: 9, scoreAbove: 9.5,
    minimums: [[5, 6, 6, 6], [6, 6, 7, 7, 7], [7, 7, 7, 8, 8], [7, 8, 8, 8, 9]],
  },
  {
    first: 41, seed: 300_000_000, minimumWidth: 5, minimumHeight: 4, elements: [['crate'], ['crate', 'toggle'], ['crate', 'toggle']],
    toggles: 2, toggleTraps: [1, 1, 2, 2], maximum: 10, scoreAbove: 9.5,
    minimums: [[6, 7, 7, 7], [7, 8, 8, 8, 8], [8, 8, 9, 9, 9], [9, 9, 10, 10, 10]],
  },
  {
    first: 61, seed: 400_000_000, minimumWidth: 5, minimumHeight: 4,
    elements: [['gate'], ['gate', 'crate'], ['gate', 'toggle'], ['gate', 'toggle'], ['gate', 'toggle']],
    toggles: 2, toggleTraps: [1, 1, 1, 1], maximum: 11, scoreAbove: 10,
    minimums: [[7, 8, 8, 8], [8, 9, 9, 9, 9], [9, 9, 10, 10, 10], [10, 10, 11, 11, 11]],
  },
  {
    first: 81, seed: 500_000_000, minimumWidth: 5, minimumHeight: 4, elements: [['crate', 'toggle', 'gate']],
    toggles: 5, toggleTraps: [2, 2, 3, 3], maximum: 14, scoreAbove: 10.5,
    minimums: [[8, 9, 9, 9, 10], [10, 10, 10, 11, 11], [11, 11, 12, 12, 12], [12, 12, 13, 13, 14]],
  },
]

export const tutorials = [
  { id: 1, grid: ['..A', '...'], docks: ['W1A'] },
  { id: 2, grid: ['..A', '...'], docks: ['W1', 'S1A'] },
  { id: 3, grid: ['...A', '....', 'B...'], docks: ['W1', 'S1A', 'E3B'] },
  { id: 4, grid: ['B..A', '....', '....'], docks: ['W1', 'S2A', 'E1B'] },
  { id: 5, grid: ['....', '....', 'A..B'], docks: ['E3', 'N3A', 'N4B'] },
  { id: 21, grid: ['..A..', '.....', '.....'], docks: ['W1T', 'S5A'] },
  { id: 41, grid: ['..X.', '...A', '....'], docks: ['N4', 'W1', 'S2A'] },
  { id: 61, grid: ['.GA.', 'X...', '...+'], docks: ['W1A', 'E2', 'S4'] },
]

export type Selected = Layout & { id: number; attempt: number }

const hasToggle = (candidate: Candidate) => elementsOf(candidate).includes('toggle')
const isTrap = ({ difficulty }: Candidate) => difficulty.toggleWrongMoves > 0

export function selectWorld(world: World, candidates: readonly Candidate[], seen: Set<string>): Selected[] {
  const fives = world.minimums.map((minimums, row) => ({
    last: world.first + row * 5 + 4, traps: world.toggleTraps[row], open: [...minimums], chosen: [] as Candidate[],
  }))

  // Takes the candidate nearest to the score of any open place in the five.
  function choose({ last, open, chosen }: (typeof fives)[number], fits: (candidate: Candidate) => boolean) {
    const places = open.flatMap((minimum, place) => candidates
      .filter(({ difficulty }) => difficulty.minimum === minimum)
      // The whole five must suit its last and strictest level. The first generated five keeps to two parcels.
      .filter(({ difficulty }) => last > 10 ? !isTrivial(last, difficulty) : difficulty.parcels === 2)
      .filter((candidate) => fits(candidate) && !seen.has(layoutKey(candidate)))
      .map((candidate) => ({ candidate, place, distance: Math.abs(candidate.difficulty.score - minimum - world.scoreAbove) })))
    const [best] = places.sort((first, second) =>
      first.distance - second.distance || first.candidate.attempt - second.candidate.attempt)
    if (!best) throw new Error(`Levels up to ${last} have no candidate for the minimums ${open.join(', ')}`)
    seen.add(layoutKey(best.candidate))
    open.splice(best.place, 1)
    chosen.push(best.candidate)
  }

  // The levels with a special task choose first, they have the fewest candidates.
  for (const five of fives) {
    while (five.chosen.length < five.traps) choose(five, isTrap)
  }
  for (const five of fives) {
    const everywhere = world.toggles === 5
    while (!everywhere && five.chosen.length < world.toggles) choose(five, hasToggle)
    const allowed = (candidate: Candidate) => hasToggle(candidate) === everywhere
    if (five.open.length > 0 && !five.chosen.some(({ difficulty }) => difficulty.stopper)) {
      choose(five, (candidate) => allowed(candidate) && candidate.difficulty.stopper)
    }
    while (five.open.length > 0) choose(five, allowed)
  }

  return fives.flatMap(({ last, chosen }) => chosen
    .sort((first, second) => first.difficulty.minimum - second.difficulty.minimum ||
      first.difficulty.score - second.difficulty.score || first.attempt - second.attempt)
    .map(({ grid, docks, attempt }, index) => ({ id: last + 1 - chosen.length + index, grid, docks, attempt })))
}
