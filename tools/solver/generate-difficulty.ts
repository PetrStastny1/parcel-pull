import { writeFileSync } from 'node:fs'
import { difficultyReport, reportedLevels } from './difficulty-report.ts'

writeFileSync(new URL('../../docs/game/DIFFICULTY.md', import.meta.url), difficultyReport(reportedLevels()))
