import { countedKey } from '../../i18n/index.ts'
import type { Language } from '../../i18n/index.ts'
import type { Item } from '../../game/rewards.ts'
import { addVideoIcon, meter } from '../dialog.ts'
import type { Pane } from '../dialog.ts'
import { icon } from '../icons.ts'
import { glassLook } from '../images.ts'
import { lookName, shopPicture } from '../looks.ts'

// What the card shows: the stars of this win, the chest a tenth level opens, or the end of the campaign.
export type WonView = 'stars' | 'chest' | 'final'

export type WonResult = {
  view: WonView
  language: Language
  stars: number
  moves: number
  // The moves that earn three stars; only asked for when this win has fewer.
  threeStarsAt: number
  // Everything the campaign has paid in stars, shown at its end.
  starTotal: number
  starMaximum: number
  // Coins this win paid for its new stars and those a video doubled them with; zero when no star was new.
  earnedCoins: number
  doubledCoins: number
  // The wallet as this card shows it: a chest of this win that is still closed is not in it yet.
  balance: number
  // What a video would add now; missing when there is nothing to double or no video to offer.
  doubling?: number
  chestCoins: number
  // The chest of this win has not been opened yet.
  chestWaiting: boolean
  // The cheapest look the player does not own; missing once they own them all.
  nextLook?: Item
  // The levels left to the next chest; missing after the last one.
  levelsToChest?: number
  streak: number
  // The next level is open to play.
  hasNext: boolean
  // This win is the end of a finished campaign.
  isFinal: boolean
  celebrate: boolean
  justDoubled: boolean
}

export type WonActions = {
  next: () => void
  openChest: () => void
  finish: () => void
  replay: () => void
  levels: () => void
  home: () => void
  double: () => void
  shop: () => void
}

const calm = () => document.documentElement.hasAttribute('data-calm')

// The three stars sit left, middle, right; a win earns them left, right, middle.
const starSlots = [1, 3, 2] as const

function picture(source: string, className = '') {
  const image = document.createElement('img')
  image.src = source
  image.alt = ''
  image.draggable = false
  if (className) image.className = className
  return image
}

function figure(text: string | number, className = '') {
  const element = document.createElement('b')
  element.textContent = String(text)
  if (className) element.className = className
  return element
}

function note(text: string) {
  const element = document.createElement('span')
  element.className = 'won-note'
  element.textContent = text
  return element
}

function pill(label: string, ...parts: Node[]) {
  const element = document.createElement('div')
  element.className = 'won-pill'
  element.setAttribute('role', 'group')
  element.setAttribute('aria-label', label)
  element.append(...parts)
  return element
}

function coinPicture() {
  const coin = document.createElement('span')
  coin.className = 'coin'
  coin.setAttribute('aria-hidden', 'true')
  return coin
}

// The coins fill in from zero.
function countUp(element: HTMLElement, to: number, duration: number, delay: number) {
  const started = performance.now() + delay
  const step = (now: number) => {
    const part = Math.min(1, Math.max(0, (now - started) / duration))
    element.textContent = `+${Math.round(to * (1 - (1 - part) ** 3))}`
    if (part < 1 && element.isConnected) requestAnimationFrame(step)
  }
  element.textContent = '+0'
  requestAnimationFrame(step)
}

function trophy(result: WonResult, { copy }: Pane) {
  const element = document.createElement('div')
  element.className = 'won-trophy'
  const box = document.createElement('div')
  box.className = 'won-trophy-box'
  element.append(box)
  if (result.view === 'chest') {
    box.dataset.kind = 'chest'
    element.setAttribute('aria-hidden', 'true')
    box.append(picture(glassLook.chest(true)))
    return element
  }
  const earned = result.view === 'final' ? 3 : result.stars
  element.setAttribute('role', 'img')
  element.setAttribute('aria-label', copy('stars', { count: earned }))
  starSlots.forEach((rank, slot) => box.append(picture(glassLook.star(rank <= earned), `star-${slot + 1}`)))
  return element
}

// The coins this card has just paid and what the wallet holds after them.
function wallet(result: WonResult) {
  if (result.view === 'chest') return { gained: result.chestCoins, balance: result.balance }
  return { gained: result.earnedCoins + result.doubledCoins, balance: result.balance }
}

function pills({ copy }: Pane, result: WonResult) {
  const row = document.createElement('div')
  row.className = 'won-pills'
  if (result.view === 'final') {
    const stars = pill(
      copy('stars', { count: result.starTotal }),
      picture(glassLook.star(true)), figure(result.starTotal), note(copy('ofCount', { count: result.starMaximum })),
    )
    const coins = pill(copy('coinBalance', { count: result.balance }), coinPicture(), figure(result.balance))
    row.append(stars, coins)
    return row
  }
  const { gained, balance } = wallet(result)
  if (result.view === 'stars') row.append(pill(copy('moves', { count: result.moves }), note(copy('movesLabel')), figure(result.moves)))
  const label = [gained > 0 ? copy('coinsEarned', { count: gained }) : '', copy('coinBalance', { count: balance })]
  const coins = pill(label.filter(Boolean).join(', '), coinPicture())
  if (gained > 0) {
    const amount = figure(`+${gained}`, 'won-gain')
    if (result.justDoubled) amount.classList.add('won-doubled')
    if (result.celebrate && !calm()) countUp(amount, gained, result.view === 'chest' ? 600 : 900, result.view === 'chest' ? 150 : 500)
    coins.append(amount, note(copy('youHave', { count: balance })))
  } else {
    coins.append(figure(balance))
  }
  row.append(coins)
  return row
}

function lookRow({ copy }: Pane, result: WonResult, look: Item, shop: () => void) {
  const { gained, balance } = wallet(result)
  const part = Math.min(1, balance / look.price)
  const row = document.createElement('button')
  row.type = 'button'
  row.className = 'won-look'
  row.dataset.action = 'shop'
  row.addEventListener('click', shop)
  const title = document.createElement('span')
  title.textContent = copy('nextLook', { name: copy(lookName(look.id)) })
  const amount = document.createElement('span')
  amount.textContent = part >= 1 ? copy('canBuy') : `${balance} / ${look.price}`
  const name = document.createElement('span')
  name.className = 'won-look-name'
  name.append(title, amount)
  const before = result.celebrate && !calm() ? Math.max(0, (balance - gained) / look.price) : part
  const body = document.createElement('span')
  body.className = 'won-look-body'
  body.append(name, meter(part, before))
  row.append(picture(shopPicture(look.id)), body)
  return row
}

function mini(first: Node, title: string, detail: string) {
  const element = document.createElement('div')
  element.className = 'won-mini'
  const words = document.createElement('span')
  const small = document.createElement('small')
  small.textContent = detail
  words.append(title, small)
  element.append(first, words)
  return element
}

function aside(pane: Pane, result: WonResult, shop: () => void) {
  const { copy } = pane
  const row = document.createElement('div')
  row.className = 'won-aside'
  if (result.nextLook) row.append(lookRow(pane, result, result.nextLook, shop))
  if (result.levelsToChest !== undefined) {
    const unit = countedKey(result.language, 'chestIn', result.levelsToChest)
    row.append(mini(picture(glassLook.chest(false)), copy('chest'), copy(unit, { count: result.levelsToChest })))
  }
  const streak = mini(icon('streak'), copy('streak', { count: result.streak }), copy('streakDetail'))
  streak.classList.add('won-streak')
  row.append(streak)
  return row
}

export function renderWon(pane: Pane, result: WonResult, actions: WonActions) {
  const { copy, details, add } = pane
  const card = details.closest('dialog')
  if (card) card.dataset.view = result.view

  const subtitle = document.createElement('p')
  subtitle.className = 'won-subtitle'
  if (result.view === 'chest') subtitle.textContent = copy('chestDetail')
  else if (result.view === 'final') subtitle.textContent = copy('gameWonDetail')
  else if (result.stars === 3) subtitle.textContent = copy('bestRoute')
  else subtitle.textContent = copy(countedKey(result.language, 'threeStarsAt', result.threeStarsAt), { count: result.threeStarsAt })
  details.append(subtitle, trophy(result, pane), pills(pane, result))

  const actionRow = details.nextElementSibling
  const pair = (first: HTMLElement, second: HTMLElement) => {
    const more = document.createElement('div')
    more.className = 'won-more'
    more.append(first, second)
    actionRow?.append(more)
  }

  if (result.view === 'final') {
    add(result.starTotal < result.starMaximum ? 'fillStars' : 'pickLevel', actions.levels, true)
    pair(add('shop', actions.shop), add('home', actions.home))
    return
  }

  if (result.view === 'stars' && result.chestWaiting) {
    add('openChest', actions.openChest, true)
  } else if (result.hasNext) {
    add('next', actions.next, true).append(icon('play'))
  } else if (result.isFinal) {
    add('continue', actions.finish, true).append(icon('play'))
  } else {
    add('levels', actions.levels, true)
  }
  if (result.view === 'stars' && result.doubling !== undefined) {
    const video = add('doubleCoins', actions.double)
    video.textContent = copy('doubleCoins', { count: result.doubling })
    addVideoIcon(video)
  }
  actionRow?.append(aside(pane, result, actions.shop))
  if (result.view === 'stars') {
    // Without a next level the levels are the main button already.
    const second = result.hasNext || result.isFinal || result.chestWaiting ? add('levels', actions.levels) : add('home', actions.home)
    pair(add('replay', actions.replay), second)
  }
}
