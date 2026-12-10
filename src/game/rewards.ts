export const coinsPerStar = 5
// A rewarded video for a hint is offered at most once in this time; coins and the stock have no pause.
export const hintVideoPauseMs = 60_000

export const slots = ['parcel', 'board'] as const
export type Slot = (typeof slots)[number]

export type Item = { id: string; slot: Slot; price: number }

// Names and looks come from the design; the ids only tie a purchase to its slot. The first item of a slot is free.
export const catalog: readonly Item[] = [
  { id: 'parcel-1', slot: 'parcel', price: 0 },
  { id: 'board-1', slot: 'board', price: 0 },
  { id: 'parcel-2', slot: 'parcel', price: 50 },
  { id: 'board-2', slot: 'board', price: 100 },
  { id: 'parcel-3', slot: 'parcel', price: 150 },
  { id: 'board-3', slot: 'board', price: 200 },
  { id: 'parcel-4', slot: 'parcel', price: 300 },
  { id: 'board-4', slot: 'board', price: 400 },
  { id: 'parcel-5', slot: 'parcel', price: 500 },
]

export type Wardrobe = { owned: readonly string[]; equipped: Readonly<Record<Slot, string>> }

export const defaultWardrobe: Wardrobe = { owned: [], equipped: { parcel: 'parcel-1', board: 'board-1' } }

export function findItem(id: string) {
  return catalog.find((item) => item.id === id)
}

export function isOwned(owned: readonly string[], item: Item) {
  return item.price === 0 || owned.includes(item.id)
}

// The cheapest paid item the player does not own yet.
export function nextReward(owned: readonly string[]) {
  return catalog.filter((item) => !isOwned(owned, item)).sort((first, second) => first.price - second.price)[0]
}

export function buyItem(coins: number, owned: readonly string[], id: string) {
  const item = findItem(id)
  if (!item || isOwned(owned, item) || coins < item.price) return undefined
  return { coins: coins - item.price, owned: [...owned, item.id] }
}

export function equipItem(wardrobe: Wardrobe, id: string): Wardrobe | undefined {
  const item = findItem(id)
  if (!item || !isOwned(wardrobe.owned, item)) return undefined
  return { ...wardrobe, equipped: { ...wardrobe.equipped, [item.slot]: item.id } }
}

// Unknown items are dropped and an equipped item the player does not own falls back to the slot's free one.
export function sanitizeWardrobe(owned: unknown, equipped: unknown): Wardrobe {
  const ids = Array.isArray(owned)
    ? [...new Set(owned.filter((id): id is string => typeof id === 'string'))]
      .filter((id) => { const item = findItem(id); return item !== undefined && item.price > 0 })
    : []
  const chosen = typeof equipped === 'object' && equipped !== null ? equipped as Record<string, unknown> : {}
  const result = { ...defaultWardrobe.equipped }
  for (const slot of slots) {
    const item = typeof chosen[slot] === 'string' ? findItem(chosen[slot]) : undefined
    if (item && item.slot === slot && isOwned(ids, item)) result[slot] = item.id
  }
  return { owned: ids, equipped: result }
}

export function starCoins(paidStars: number, stars: number) {
  return Math.max(0, stars - paidStars) * coinsPerStar
}

export function canWatchHintVideo(lastWatchedAt: number | undefined, now: number) {
  return lastWatchedAt === undefined || now - lastWatchedAt >= hintVideoPauseMs
}
