import { addCost, addVideoIcon, paragraph } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

export type HintOffer = {
  stock: number
  coins: number
  price: number
  canUseStock: boolean
  canBuy: boolean
  canWatch: boolean
}

export type HintActions = { useStock: () => void; buy: () => void; watch: () => void; resume: () => void }

export function renderHint({ copy, details, add }: Pane, offer: HintOffer, handlers: HintActions) {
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
    // The way on without an ad is never smaller than the offer of one.
    add('resume', handlers.resume, true)
  }
  if (offer.canWatch) {
    addVideoIcon(add('hintForVideo', handlers.watch))
  }
}
