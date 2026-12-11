import { boards } from '../../src/levels/boards.ts'
import manifest from '../../src/levels/boards.json' with { type: 'json' }
import { tutorials, worlds } from './campaign.ts'
import { elementsOf } from './candidates.ts'
import { difficultyOf, isTrivial, simulations, trivialWins } from './difficulty.ts'
import type { Difficulty } from './difficulty.ts'

export type ReportedLevel = Difficulty & { id: number; world: number; tutorial: boolean; trivial: boolean }

const elementNames = { crate: 'bedna', toggle: 'přepínací magnet', gate: 'spínač a brána' }

export function reportedLevels(): ReportedLevel[] {
  return boards.map((board) => {
    const difficulty = difficultyOf(board)
    const tutorial = tutorials.some(({ id }) => id === board.id)
    return {
      ...difficulty, id: board.id, world: Math.ceil(board.id / 20), tutorial,
      trivial: !tutorial && isTrivial(board.id, difficulty),
    }
  })
}

const decimal = (value: number) => value.toFixed(1).replace('.', ',')
const percent = (share: number) => `${decimal(share * 100)} %`
const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

export function difficultyReport(levels: readonly ReportedLevel[]): string {
  const regular = levels.filter(({ tutorial }) => !tutorial)
  const trivial = regular.filter((level) => level.trivial)

  const worldRows = worlds.map((_, index) => {
    const own = regular.filter(({ world }) => world === index + 1)
    return `| ${index + 1} | ${worlds[index].first}–${worlds[index].first + 19} | ${[
      mean(own.map(({ minimum }) => minimum)), mean(own.map(({ parcels }) => parcels)),
      mean(own.map(({ wrongMoves }) => wrongMoves)),
    ].map(decimal).join(' | ')} | ${percent(mean(own.map(({ greedyWins }) => greedyWins / simulations)))} | ${
      decimal(mean(own.map(({ score }) => score)))} | ${own.filter(({ stopper }) => stopper).length} / ${own.length} |`
  })
  const levelRows = levels.map((level) => {
    const elements = elementsOf(manifest[level.id - 1]).map((element) => elementNames[element]).join(', ')
    return `| ${level.id} | ${level.world} | ${level.parcels} | ${elements || '–'} | ${level.minimum} | ${
      level.shortestSolutions} | ${level.stopper ? 'ano' : 'ne'} | ${level.wrongMoves} | ${
      percent(level.greedyWins / simulations)} | ${decimal(level.score)} | ${
      level.tutorial ? 'návod' : level.trivial ? 'ano' : 'ne'} |`
  })

  return `# Obtížnost úrovní

Soubor vytváří \`node tools/solver/generate-difficulty.ts\` z \`src/levels/boards.json\`. Ručně se neupravuje.

## Souhrn

Triviálních je **${trivial.length} z ${regular.length}** běžných úrovní (${percent(trivial.length / regular.length)}), hranice je 18. Návodů je ${levels.length - regular.length} a do podílu se nepočítají.

Triviální je úroveň, která má minimum menší než počet zásilek + 2 (od 10. úrovně + 3), nemá svůdný špatný tah, nebo ji hladový hráč dohraje aspoň v ${trivialWins} z ${simulations} pokusů. Hladový hráč volí doručení, pak přesun do pruhu doku, jinak náhodně, a nevrací se hned zpět. Nikdy nepoužije Zpět a skončí ve slepé cestě nebo po trojnásobku minima.

Průměry bez návodů:

| Svět | Úrovně | Minimum | Zásilky | Svůdné špatné tahy | Hladový hráč | Skóre | Zarážka |
|---:|---|---:|---:|---:|---:|---:|---:|
${worldRows.join('\n')}

Sloupce: *zarážka* říká, že každé nejkratší řešení potřebuje zastavit zásilku o jinou zásilku. *Svůdné špatné tahy* je počet tahů z poloh na nejkratších řešeních, které doručí zásilku nebo ji přivedou do pruhu jejího doku, a výhra pak už dosažitelná není. *Hladový hráč* je jeho úspěšnost. *Skóre* = minimum + zásilky + 4 × neúspěšnost hladového hráče + svůdné špatné tahy / 2 (nejvýš 4) + 2 za zarážku + společné posuny zásilek / 2 (nejvýš 2) − log₂(počet nejkratších řešení) / 2.

## Úrovně

| Úroveň | Svět | Zásilky | Prvky | Minimum | Nejkratší řešení | Zarážka | Svůdné špatné tahy | Hladový hráč | Skóre | Triviální |
|---:|---:|---:|---|---:|---:|---|---:|---:|---:|---|
${levelRows.join('\n')}
`
}
