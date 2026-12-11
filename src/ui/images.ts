// The only place that names picture files (docs/design/assets/ASSETS.md). A second look is a second map of this shape.
export type World = 1 | 2 | 3 | 4 | 5
export type ParcelSkin = 1 | 2 | 3 | 4 | 5
export type BoardSkin = 1 | 2 | 3 | 4
export type Kind = 'a' | 'b' | 'c'
export type Side = 'n' | 'e' | 's' | 'w'
export type ShopImage = `parcel-${ParcelSkin}` | `board-${BoardSkin}`

const at = (file: string) => `img/${file}.webp`

export const glassLook = {
  background: (world: World, tall: boolean) => at(tall ? `bg-${world}-tall` : `bg-${world}`),
  board: (skin: BoardSkin) => at(`board-${skin}`),
  parcel: (skin: ParcelSkin, kind: Kind) => at(`parcel-${skin}-${kind}`),
  dock: (kind: Kind, side: Side) => at(`dock-${kind}-${side}`),
  magnet: (side: Side, down: boolean) => at(down ? `holder-${side}-down` : `holder-${side}`),
  crate: at('crate'),
  wall: at('wall'),
  switch: at('switch'),
  gate: (open: boolean) => at(open ? 'gate-open' : 'gate-closed'),
  star: (won: boolean) => at(won ? 'star' : 'star-empty'),
  chest: (open: boolean) => at(open ? 'chest-open' : 'chest'),
  shop: (item: ShopImage) => at(`shop-${item}`),
}

// Twenty levels per world, five worlds.
export function worldOf(levelId: number): World {
  return Math.min(5, Math.max(1, Math.ceil(levelId / 20))) as World
}

export function setBackground(world: World, tall: boolean) {
  // The property is read in the stylesheet, so a relative path would be resolved against the built CSS file, not the page.
  document.documentElement.style.setProperty('--bg-image', `url("${new URL(glassLook.background(world, tall), document.baseURI).href}")`)
}
