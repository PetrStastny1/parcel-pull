import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { boards } from '../../src/levels/boards.ts'
import { solve } from './solve.ts'

const directory = new URL('../../src/levels/distances/', import.meta.url)
rmSync(directory, { recursive: true, force: true })
mkdirSync(directory)
const minimums = boards.map((board) => {
  const { minimum, winning } = solve(board)
  writeFileSync(new URL(`${board.id}.json`, directory), `${JSON.stringify(Object.fromEntries(winning))}\n`)
  return minimum
})
writeFileSync(new URL('../../src/levels/minimums.json', import.meta.url), `${JSON.stringify(minimums)}\n`)
