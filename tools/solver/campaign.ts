import type { campaignCandidates, elementCampaignCandidates } from './candidates.ts'

const curatedAttempts = [
  [6152, 13454, 21810, 18249],
  [2223, 42661, 10369, 9892, 38851, 20509, 23880, 16012, 31080, 29350, 48597, 24612],
  [39349, 6654, 37841, 13183, 15498, 112, 48093, 3432, 41337, 51188, 234011, 28061],
]

export function curateCampaign({ phases, legacy }: ReturnType<typeof campaignCandidates>) {
  const legacyLevelIds: Record<number, number> = {}
  let levelId = 12

  const levels = curatedAttempts.flatMap((attempts, phaseIndex) => {
    const phase = phases[phaseIndex]
    return attempts.map((attempt) => {
      const historical = phaseIndex === curatedAttempts.length - 1
        ? legacy.find((candidate) => candidate.attempt === attempt)
        : undefined
      const candidate = historical ?? phase.accepted.find((entry) => entry.attempt === attempt)
      if (!candidate) throw new Error(`Seed ${phase.seed} did not produce curated attempt ${attempt}`)

      const id = ++levelId
      if (historical) legacyLevelIds[historical.previousId] = id
      return { ...candidate, id, seed: phase.seed }
    })
  })

  return { levels, legacyLevelIds }
}

// Hand-made tutorials open the crate, toggle and gate phases with one new element each.
export const tutorials = [
  { id: 41, grid: ['AX.', '...'], docks: ['E1A', 'S3'] },
  { id: 53, grid: ['A...', '.B..'], docks: ['N2A', 'N1B', 'E1T'] },
  { id: 65, grid: ['+AG', '.#B'], docks: ['N2A', 'E1B', 'N3', 'W1'] },
]

// Attempts per element phase in campaign order, levels 42-52, 54-64, 66-76, 77-88 and 89-100.
export const curatedElementAttempts: readonly (readonly number[])[] = [
  [15050, 24897, 32763, 33267, 9031, 23466, 39766, 39853, 16807, 41701, 20959],
  [2983, 33403, 68684, 102826, 14269, 76981, 64796, 53355, 91661, 109739, 35981],
  [63682, 66826, 85786, 57338, 27686, 27530, 38640, 14590, 39842, 13054, 40545],
  [118190, 120030, 120561, 37029, 195420, 101579, 80688, 121707, 29182, 63102, 172149, 106041],
  [121114, 127382, 165423, 143433, 153656, 161022, 85708, 110232, 11410, 128567, 190606, 131615],
]

export function curateElementCampaign(phases: Awaited<ReturnType<typeof elementCampaignCandidates>>) {
  return phases.flatMap(({ seed, first, accepted }, phaseIndex) => {
    const tutorial = tutorials.find(({ id }) => id === first - 1)
    const curated = curatedElementAttempts[phaseIndex].map((attempt, offset) => {
      const candidate = accepted.find((entry) => entry.attempt === attempt)
      if (!candidate) throw new Error(`Seed ${seed} did not produce curated attempt ${attempt}`)
      return { ...candidate, id: first + offset, seed }
    })
    return tutorial ? [tutorial, ...curated] : curated
  })
}
