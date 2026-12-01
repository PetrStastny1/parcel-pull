import { parcels } from '../game/logic/game.ts'
import type { Board, Magnet, Side, State } from '../game/logic/game.ts'
import manifest from './boards.json' with { type: 'json' }

const sides: readonly Side[] = ['N', 'E', 'S', 'W']

export function parseBoard(id: number, grid: readonly string[], docks: readonly string[]): Board {
  const height = grid.length
  const width = grid[0]?.length ?? 0
  const invalid = (reason: string) => new Error(`Invalid level ${id}: ${reason}`)

  if (height < 2 || height > 4 || width < 3 || width > 5 ||
      grid.some((row) => row.length !== width || !/^[.#ABCX+G]+$/.test(row))) {
    throw invalid('grid')
  }
  if (docks.length < 1 || docks.length > 10) throw invalid('magnet count')

  const cells = grid.join('')
  const walls = new Set<number>()
  const initial: { -readonly [Key in keyof State]: State[Key] } = { A: -1, B: -1, C: -1 }
  const crates: number[] = []
  const switches: number[] = []
  const gates: number[] = []

  for (const [cell, glyph] of [...cells].entries()) {
    if (glyph === '#') walls.add(cell)
    if (glyph === 'X') crates.push(cell)
    if (glyph === '+') switches.push(cell)
    if (glyph === 'G') gates.push(cell)
    if (glyph === 'A' || glyph === 'B' || glyph === 'C') {
      if (initial[glyph] !== -1) throw invalid('duplicate parcel')
      initial[glyph] = cell
    }
  }
  if (parcels.every((parcel) => initial[parcel] === -1)) throw invalid('missing parcel')
  if (crates.length > 1) throw invalid('crate count')
  if (switches.length > 1 || gates.length > 1) throw invalid('gate pair count')
  if (gates.length > switches.length) throw invalid('gate without switch')
  if (switches.length > gates.length) throw invalid('switch without gate')
  if (crates.length === 1) initial.crate = crates[0]

  const slots = new Set<string>()
  const magnets = docks.map((dock): Magnet => {
    const match = /^([NESW])([1-5])([ABC])?(T)?$/.exec(dock)
    if (match === null) throw invalid('magnet code')
    if (match[3] !== undefined && match[4] !== undefined) throw invalid('toggle dock')

    const side = sides.find((candidate) => candidate === match[1])
    if (side === undefined) throw invalid('magnet side')

    const index = Number(match[2]) - 1
    const vertical = side === 'N' || side === 'S'
    if (index >= (vertical ? width : height)) throw invalid('magnet index')

    const slot = dock.slice(0, 2)
    if (slots.has(slot)) throw invalid('duplicate magnet position')
    slots.add(slot)

    const lane = Array.from({ length: vertical ? height : width }, (_, offset) => {
      switch (side) {
        case 'N': return offset * width + index
        case 'E': return index * width + width - 1 - offset
        case 'S': return (height - 1 - offset) * width + index
        case 'W': return index * width + offset
      }
    })
    const parcel = parcels.find((candidate) => candidate === match[3])
    return {
      id: dock, side, index, lane,
      ...(parcel === undefined ? {} : { parcel }),
      ...(match[4] === undefined ? {} : { toggle: 0 }),
    }
  })

  for (const parcel of parcels) {
    const count = magnets.filter((magnet) => magnet.parcel === parcel).length
    if (count !== Number(initial[parcel] !== -1)) throw invalid('dock and parcel mismatch')
  }

  magnets.sort((a, b) => sides.indexOf(a.side) - sides.indexOf(b.side) || a.index - b.index)
  // Polarity bits follow the solver order of the toggle magnets.
  const toggles = magnets.filter((magnet) => magnet.toggle !== undefined)
  if (toggles.length > 2) throw invalid('toggle count')
  for (const [bit, magnet] of toggles.entries()) magnet.toggle = bit
  if (toggles.length > 0) initial.polarity = 0

  const gate = gates.length === 1 ? { gate: { cell: gates[0], switch: switches[0] } } : {}
  return { id, width, height, walls, ...gate, magnets, initial }
}

export const boards = manifest.map(({ grid, docks }, index) => parseBoard(index + 1, grid, docks))
