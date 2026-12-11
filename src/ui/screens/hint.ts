import { addCost, addVideoIcon, paragraph } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

export type HintOffer = {
  // No move leads to the win any more: the window offers the way back instead of a hint, for nothing.
  deadEnd: boolean
  stock: number
  coins: number
  price: number
  canUseStock: boolean
  canBuy: boolean
  canWatch: boolean
}

export type HintActions = { useStock: () => void; buy: () => void; watch: () => void; resume: () => void; undo: () => void }

export function renderHint({ copy, details, add }: Pane, offer: HintOffer, handlers: HintActions) {
  if (offer.deadEnd) {
    details.append(paragraph(copy('deadEnd')))
    add('undo', handlers.undo, true)
    add('resume', handlers.resume)
    return
  }
  details.append(paragraph(copy('hintDetail')))
  if (offer.canUseStock) {
    add('hintUse', handlers.useStock, true).textContent = copy('hintUse', { count: offer.stock })
    return
  }
  if (offer.canBuy) {
    const purchase = add('hintForCoins', handlers.buy, true)
    purchase.textContent = copy('hintForCoins', { count: '' }).trimEnd()
    addCost(purchase, offer.price)
  } else {
    details.append(paragraph(copy('hintShort', { count: offer.coins, price: offer.price })))
  }
  if (offer.canWatch) {
    addVideoIcon(add('hintForVideo', handlers.watch))
  }
}
