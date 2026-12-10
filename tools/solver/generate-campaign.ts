import { writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { attemptsPerWorld, selectWorld, tutorials, worlds } from './campaign.ts'
import { layoutKey, worldCandidates } from './candidates.ts'
import type { Candidate } from './candidates.ts'

// Generates the campaign: draws the candidates of each world, selects the levels and writes the manifest
// and the attempt of each generated level. The attempts are independent, so the threads only share them out.
type Share = { world: number; from: number; to: number }

const share = 20_000
const shares: Share[] = worlds.flatMap((_, world) =>
  Array.from({ length: attemptsPerWorld / share }, (_, index) =>
    ({ world, from: index * share + 1, to: (index + 1) * share })))

async function drawPools(): Promise<Candidate[][]> {
  const pools = worlds.map((): Candidate[] => [])
  let next = 0
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 2) }, () =>
    new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url))
      let current: Share | undefined
      const assign = () => {
        current = shares[next++]
        if (current) worker.postMessage(current)
        else void worker.terminate().then(() => resolve())
      }
      worker.on('message', (candidates: Candidate[]) => {
        if (current) pools[current.world].push(...candidates)
        assign()
      })
      worker.once('error', reject)
      assign()
    })))
  return pools.map((pool) => pool.sort((first, second) => first.attempt - second.attempt))
}

if (isMainThread) {
  const pools = await drawPools()
  for (const [index, pool] of pools.entries()) {
    process.stdout.write(`World ${index + 1}: ${pool.length} candidates in ${attemptsPerWorld} attempts\n`)
  }
  const seen = new Set(tutorials.map(layoutKey))
  const generated = worlds.flatMap((world, index) => selectWorld(world, pools[index], seen))
  const levels = [...tutorials, ...generated].sort((first, second) => first.id - second.id)

  const manifest = levels.map(({ grid, docks }) => `  ${JSON.stringify({ grid, docks })}`).join(',\n')
  writeFileSync(new URL('../../src/levels/boards.json', import.meta.url), `[\n${manifest}\n]\n`)
  const attempts = Object.fromEntries(generated.map(({ id, attempt }) => [id, attempt]))
  writeFileSync(new URL('attempts.json', import.meta.url), `${JSON.stringify(attempts, null, 2)}\n`)
} else {
  parentPort?.on('message', ({ world, from, to }: Share) => {
    parentPort?.postMessage(worldCandidates(worlds[world], from, to))
  })
}
