import type { BoardLook } from '../game/render/board.ts'
import type { MessageKey } from '../i18n/index.ts'
import { glassLook } from './images.ts'
import type { BoardSkin, Kind, ParcelSkin, ShopImage, Side } from './images.ts'

// The ids of the catalog are the keys of the look names and the names of the shop pictures.
export const lookName = (id: string) => id as MessageKey
export const shopPicture = (id: string) => glassLook.shop(id as ShopImage)

// The pieces and the frame of a board in the looks with these catalog ids.
export function boardLook(parcelId: string, boardId: string): BoardLook {
  const parcelSkin = Number(parcelId.split('-')[1]) as ParcelSkin
  const boardSkin = Number(boardId.split('-')[1]) as BoardSkin
  return {
    board: glassLook.board(boardSkin),
    parcel: (parcel) => glassLook.parcel(parcelSkin, parcel.toLowerCase() as Kind),
    dock: (parcel, edge) => glassLook.dock(parcel.toLowerCase() as Kind, edge.toLowerCase() as Side),
    holder: (edge, down) => glassLook.magnet(edge.toLowerCase() as Side, down),
    crate: glassLook.crate,
    wall: glassLook.wall,
    switch: glassLook.switch,
    gate: glassLook.gate,
  }
}
