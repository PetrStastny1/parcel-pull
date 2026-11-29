import { deepStrictEqual, ok } from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import type { Rollup } from 'vite'

const firstDownloadLimit = 500_000
const distanceTable = /\/src\/levels\/distances\/(\d+)\.json$/

const outDir = mkdtempSync(join(tmpdir(), 'parcel-pull-budget-'))
after(() => rmSync(outDir, { recursive: true, force: true }))

async function productionBuild() {
  const result = await build({ logLevel: 'silent', build: { outDir, emptyOutDir: true } })
  if (!('output' in result)) throw new Error('Expected a single production build output')
  return result.output
}

test('the first download without the SDK fits 500 kB gzip and carries only the level 1 table', async () => {
  const output = await productionBuild()
  const chunks = new Map(output.flatMap((file) => file.type === 'chunk' ? [[file.fileName, file]] : []))
  const entry = [...chunks.values()].find((chunk) => chunk.isEntry)
  if (!entry) throw new Error('The build has no entry chunk')

  const initial = new Set<Rollup.OutputChunk>()
  const visit = (chunk: Rollup.OutputChunk) => {
    if (initial.has(chunk)) return
    initial.add(chunk)
    for (const name of chunk.imports) {
      const imported = chunks.get(name)
      if (!imported) throw new Error(`Missing chunk ${name}`)
      visit(imported)
    }
  }
  visit(entry)
  const levelOne = [...chunks.values()].find((chunk) => chunk.facadeModuleId?.match(distanceTable)?.[1] === '1')
  if (!levelOne) throw new Error('The level 1 table is not a separate chunk')
  visit(levelOne)

  const tables = [...initial].flatMap((chunk) => chunk.moduleIds.filter((id) => distanceTable.test(id)))
  deepStrictEqual(tables.map((id) => id.match(distanceTable)?.[1]), ['1'])

  const styles = [...initial].flatMap((chunk) => [...(chunk.viteMetadata?.importedCss ?? [])])
  ok(styles.length > 0, 'The entry imports its stylesheet')
  const files = ['index.html', ...[...initial].map((chunk) => chunk.fileName), ...styles]
  const gzipBytes = files.reduce(
    (sum, file) => sum + gzipSync(readFileSync(join(outDir, file)), { level: 6 }).byteLength, 0,
  )
  ok(gzipBytes <= firstDownloadLimit, `First download is ${gzipBytes} B gzip, over ${firstDownloadLimit} B: ${files.join(', ')}`)
})
