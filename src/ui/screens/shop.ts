import { catalog, isOwned, slots } from '../../game/rewards.ts'
import type { Item, Slot, Wardrobe } from '../../game/rewards.ts'
import { actionButton, meter } from '../dialog.ts'
import type { Pane } from '../dialog.ts'
import { icon } from '../icons.ts'
import { lookName, shopPicture } from '../looks.ts'

export type ShopState = Wardrobe & { coins: number }

type LookState = 'equipped' | 'owned' | 'affordable' | 'short'

// The look the player has last chosen in each group and the group they chose in; it starts from what they wear.
type Pick = Record<Slot, string> & { last: Slot }
let pick: Pick | undefined

export function resetShopPick() {
  pick = undefined
}

function lookState({ coins, owned, equipped }: ShopState, item: Item): LookState {
  if (equipped[item.slot] === item.id) return 'equipped'
  if (isOwned(owned, item)) return 'owned'
  return coins >= item.price ? 'affordable' : 'short'
}

function make<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className: string, ...children: (Node | string)[]) {
  const created = document.createElement(tag)
  created.className = className
  created.append(...children)
  return created
}

function coinPicture() {
  const coin = make('span', 'coin')
  coin.setAttribute('aria-hidden', 'true')
  return coin
}

function cost(price: number) {
  return make('span', 'cost', coinPicture(), String(price))
}

export function renderShop(
  { copy, details }: Pane,
  shop: ShopState,
  actions: { choose: (id: string) => void },
) {
  pick ??= { parcel: shop.equipped.parcel, board: shop.equipped.board, last: 'parcel' }
  const chosen = pick
  const picked = () => catalog.find((item) => item.id === chosen[chosen.last]) ?? catalog[0]

  const stateText = (item: Item, state: LookState) => {
    switch (state) {
      case 'equipped': return copy('equipped')
      case 'owned': return copy('owned')
      case 'affordable': return copy('lookPrice', { count: item.price })
      case 'short': return copy('lookMissing', { price: item.price, count: item.price - shop.coins })
    }
  }

  const tile = (item: Item) => {
    const state = lookState(shop, item)
    const button = make('button', 'shop-tile')
    button.type = 'button'
    button.dataset.action = item.id
    button.dataset.state = state
    button.setAttribute('aria-label', `${copy(lookName(item.id))}, ${stateText(item, state)}`)
    const mark = make('span', 'shop-state')
    if (state === 'equipped') mark.append(make('span', 'shop-worn', icon('check')))
    else if (state === 'owned') mark.append(icon('check'))
    else mark.append(cost(item.price))
    const image = document.createElement('img')
    image.src = shopPicture(item.id)
    image.alt = ''
    image.draggable = false
    button.append(make('span', 'shop-thumb', image), make('em', 'shop-name', copy(lookName(item.id))), mark)
    button.addEventListener('click', () => {
      chosen[item.slot] = item.id
      chosen.last = item.slot
      if (state === 'owned') actions.choose(item.id)
      showPick()
    })
    return button
  }

  const group = (slot: Slot) => make(
    'section', 'shop-group',
    make('h2', 'shop-heading', copy(slot === 'parcel' ? 'shopParcels' : 'shopBoard')),
    make('div', 'shop-tiles', ...catalog.filter((item) => item.slot === slot).map(tile)),
  )

  const deal = make('div', 'shop-deal')
  deal.setAttribute('aria-live', 'polite')
  const showDeal = () => {
    const item = picked()
    const state = lookState(shop, item)
    const name = make('b', 'shop-deal-name', copy(lookName(item.id)))
    if (state === 'short') {
      const line = make('p', 'shop-deal-line', make('span', '', copy('coinsMissing', { count: item.price - shop.coins })), make('span', '', `${shop.coins} / ${item.price}`))
      deal.replaceChildren(make('div', 'shop-deal-text', name, meter(shop.coins / item.price), line))
    } else if (state === 'affordable') {
      // The coin sits between the words and the figure: "Zbude ◉ 110".
      const [before = '', after = ''] = copy('coinsLeft', { count: '|' }).split('|')
      const line = make('p', 'shop-deal-line', before, cost(shop.coins - item.price), after)
      const buy = actionButton('', () => actions.choose(item.id), true)
      buy.dataset.action = 'buy'
      buy.append(copy('buy'), cost(item.price))
      deal.replaceChildren(make('div', 'shop-deal-text', name, line), buy)
    } else {
      deal.replaceChildren(
        make('div', 'shop-deal-text', name, make('p', 'shop-deal-line', stateText(item, state))),
        make('span', 'shop-worn', icon('check')),
      )
    }
  }

  const showPick = () => {
    for (const button of details.querySelectorAll<HTMLElement>('.shop-tile')) {
      button.setAttribute('aria-pressed', String(button.dataset.action === chosen[chosen.last]))
    }
    showDeal()
  }

  // The window's own header (back arrow and title) leads the panel; the wallet joins it on the right.
  const header = details.previousElementSibling
  const wallet = make('span', 'shop-wallet', coinPicture(), String(shop.coins))
  wallet.setAttribute('role', 'group')
  wallet.setAttribute('aria-label', copy('coinBalance', { count: shop.coins }))
  header?.append(wallet)
  const stage = make('div', 'shop-stage')
  stage.setAttribute('aria-hidden', 'true')
  details.append(make('div', 'shop-side', ...(header ? [header] : []), ...slots.map(group), deal), stage)
  showPick()
}
