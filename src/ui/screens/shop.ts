import { catalog, isOwned, slots } from '../../game/rewards.ts'
import type { Item, Wardrobe } from '../../game/rewards.ts'
import { paragraph } from '../dialog.ts'
import type { Pane } from '../dialog.ts'
import { lookNames } from '../looks.ts'

export type ShopState = Wardrobe & { coins: number }

type LookState = 'equipped' | 'owned' | 'affordable' | 'short'

function lookState({ coins, owned, equipped }: ShopState, item: Item): LookState {
  if (equipped[item.slot] === item.id) return 'equipped'
  if (isOwned(owned, item)) return 'owned'
  return coins >= item.price ? 'affordable' : 'short'
}

export function renderShop(
  { copy, details, add }: Pane,
  shop: ShopState,
  actions: { choose: (id: string) => void; close: () => void },
) {
  const statusText = (item: Item, state: LookState) => {
    switch (state) {
      case 'equipped': return copy('lookEquipped')
      case 'owned': return copy('lookOwned')
      case 'affordable': return copy('lookPrice', { count: item.price })
      case 'short': return copy('lookMissing', { price: item.price, count: item.price - shop.coins })
    }
  }
  const card = (item: Item) => {
    const state = lookState(shop, item)
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'action shop-item'
    button.dataset.action = item.id
    button.dataset.state = state
    button.disabled = state === 'short'
    if (state === 'equipped') button.setAttribute('aria-current', 'true')
    const name = document.createElement('span')
    name.className = 'shop-name'
    name.textContent = copy(lookNames[item.id])
    const status = document.createElement('span')
    status.className = 'shop-status'
    status.textContent = statusText(item, state)
    button.append(name, ' ', status)
    button.addEventListener('click', () => {
      if (state !== 'equipped') actions.choose(item.id)
    })
    return button
  }

  details.append(paragraph(copy('coinBalance', { count: shop.coins }), 'shop-wallet'))
  for (const slot of slots) {
    const group = document.createElement('section')
    const heading = document.createElement('h2')
    heading.textContent = copy(slot === 'parcel' ? 'shopParcels' : 'shopBoards')
    const grid = document.createElement('div')
    grid.className = 'shop-grid'
    grid.append(...catalog.filter((item) => item.slot === slot).map(card))
    group.append(heading, grid)
    details.append(group)
  }
  add('close', actions.close, true)
}
