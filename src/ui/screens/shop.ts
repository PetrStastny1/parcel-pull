import { catalog, isOwned, slots } from '../../game/rewards.ts'
import type { Item, Slot, Wardrobe } from '../../game/rewards.ts'
import { actionButton, meter } from '../dialog.ts'
import type { Pane } from '../dialog.ts'
import { icon } from '../icons.ts'
import { createBoard } from '../../game/render/board.ts'
import { parseBoard } from '../../levels/boards.ts'
import { boardLook, lookName, shopPicture } from '../looks.ts'

export type ShopState = Wardrobe & { coins: number }

type LookState = 'equipped' | 'owned' | 'affordable' | 'short'

// The look the player has last chosen in each group and the group they chose in; it starts from what they wear.
type Pick = Record<Slot, string> & { last: Slot }
let pick: Pick | undefined

// What each look was at the last drawing, to tell a look that has just been bought.
const seen = new Map<string, LookState>()

export function resetShopPick() {
  pick = undefined
  seen.clear()
}

function lookState({ coins, owned, equipped }: ShopState, item: Item): LookState {
  if (equipped[item.slot] === item.id) return 'equipped'
  if (isOwned(owned, item)) return 'owned'
  return coins >= item.price ? 'affordable' : 'short'
}

// A small board for trying the looks on: three docks, a crate and three parcels, with nothing to play.
const previewLevel = { ...parseBoard(0, ['.B.', 'AXC'], ['N1A', 'N2B', 'N3C', 'E1', 'W2']), minimum: 0 }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-calm')

// The cell is the biggest whole pixel that fits the frame, docks and magnets into the stage.
function fitPreview(stage: HTMLElement) {
  const { clientWidth: width, clientHeight: height } = stage
  const cell = Math.floor(Math.min(width / (previewLevel.width + 1.64), height / (previewLevel.height + 1.98), 190))
  stage.style.setProperty('--cell', `${Math.max(cell, 1)}px`)
}

function previewBoard(parcelId: string, boardId: string) {
  const board = createBoard(previewLevel, () => undefined, { look: boardLook(parcelId, boardId), flipped: false })
  board.show(previewLevel.initial)
  const { element } = board
  element.querySelector('#board-layout')?.removeAttribute('id')
  element.removeAttribute('aria-describedby')
  element.inert = true
  element.classList.add('shop-preview')
  return element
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
    const before = seen.get(item.id)
    if (state === 'equipped' && (before === 'affordable' || before === 'short')) button.dataset.bought = 'true'
    seen.set(item.id, state)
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
    'section', `shop-group shop-${slot}`,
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

  const stage = make('div', 'shop-stage')
  stage.setAttribute('aria-hidden', 'true')
  let shownLook = ''
  const showPreview = () => {
    const look = `${chosen.parcel} ${chosen.board}`
    if (look === shownLook) return
    const previous = stage.querySelector('.shop-preview')
    const next = previewBoard(chosen.parcel, chosen.board)
    stage.append(next)
    if (previous && !calm()) {
      next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }).onfinish = () => previous.remove()
    } else {
      previous?.remove()
    }
    shownLook = look
  }

  const showPick = () => {
    for (const button of details.querySelectorAll<HTMLElement>('.shop-tile')) {
      button.setAttribute('aria-pressed', String(button.dataset.action === chosen[chosen.last]))
    }
    showDeal()
    showPreview()
  }

  // The window's own header (back arrow and title) leads the panel; the wallet joins it on the right.
  const header = details.previousElementSibling
  const wallet = make('span', 'shop-wallet', coinPicture(), String(shop.coins))
  wallet.setAttribute('role', 'group')
  wallet.setAttribute('aria-label', copy('coinBalance', { count: shop.coins }))
  header?.append(wallet)
  details.append(make('div', 'shop-side', ...(header ? [header] : []), ...slots.map(group), deal), stage)
  showPick()
  const observer = new ResizeObserver(() => {
    if (stage.isConnected) fitPreview(stage)
    else observer.disconnect()
  })
  observer.observe(stage)
}
