import { addVideoIcon, alertText, paragraph } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

export type HintOffer = {
  stock: number
  coins: number
  price: number
  canUseStock: boolean
  canBuy: boolean
  canWatch: boolean
  videoFailed: boolean
}

export type HintActions = { useStock: () => void; buy: () => void; watch: () => void; resume: () => void }

export function renderHint({ copy, details, add }: Pane, offer: HintOffer, actions: HintActions) {
  if (offer.videoFailed) details.append(alertText(copy('videoUnavailable')))
  if (offer.canUseStock) {
    details.append(paragraph(copy('hintStock', { count: offer.stock })))
    add('useHint', actions.useStock, true)
  }
  details.append(paragraph(copy('coinBalance', { count: offer.coins }), 'hint-wallet'))
  const purchase = add('buyHint', actions.buy, !offer.canUseStock && offer.canBuy)
  purchase.textContent = copy('buyHint', { count: offer.price })
  purchase.disabled = !offer.canBuy
  if (offer.canWatch) addVideoIcon(add('watchAd', actions.watch))
  add('resume', actions.resume)
}
