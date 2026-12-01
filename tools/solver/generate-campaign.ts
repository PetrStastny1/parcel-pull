import manifest from '../../src/levels/boards.json' with { type: 'json' }
import { curateCampaign, curateElementCampaign, tutorials } from './campaign.ts'
import { campaignCandidates, elementCampaignCandidates } from './candidates.ts'

const candidates = campaignCandidates(manifest.slice(0, 12))
// Levels 41-100 are deduplicated against the released levels 1-40 and the three tutorials.
const elementPhases = await elementCampaignCandidates([...manifest.slice(0, 40), ...tutorials])

function selection() {
  const { levels, legacyLevelIds } = curateCampaign(candidates)
  return { levels: [...levels, ...curateElementCampaign(elementPhases)], legacyLevelIds }
}

const result = process.argv.includes('--selection') ? selection() : { ...candidates, elementPhases }
process.stdout.write(`${JSON.stringify(result)}\n`)
