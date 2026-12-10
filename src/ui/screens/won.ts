import type { Item } from '../../game/rewards.ts'
import { actionButton, addVideoIcon, alertText, paragraph, starRating } from '../dialog.ts'
import type { Pane } from '../dialog.ts'
import { lookNames } from '../looks.ts'

const confettiColors = ['var(--accent)', 'var(--amber)', 'var(--magenta)', 'var(--white)']

function confetti() {
  const layer = document.createElement('div')
  layer.className = 'confetti'
  layer.setAttribute('aria-hidden', 'true')
  for (let index = 0; index < 48; index++) {
    const piece = document.createElement('span')
    piece.style.setProperty('--x', `${Math.random() * 100}vw`)
    piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 30}vw`)
    piece.style.setProperty('--spin', `${(Math.random() - 0.5) * 1440}deg`)
    piece.style.setProperty('--delay', `${Math.random() * 400}ms`)
    piece.style.setProperty('--fall', `${1400 + Math.random() * 1000}ms`)
    piece.style.setProperty('--color', confettiColors[index % confettiColors.length])
    layer.append(piece)
  }
  window.setTimeout(() => layer.remove(), 3000)
  return layer
}

export type WonResult = {
  stars: number
  starCount: number
  moves: number
  streak: number
  coins: number
  // Coins this win paid for its new stars, and those a video has doubled them with.
  earnedCoins: number
  doubledCoins: number
  // What a video would add now; missing when there is nothing to double or no video to offer.
  doubling?: number
  videoFailed: boolean
  // The cheapest look the player does not own; missing once they own them all.
  nextLook?: Item
  // The coins of a chest this win opened, or the levels left to the next one; neither after the last chest.
  chestCoins?: number
  levelsToChest?: number
  hasNext: boolean
  confetti: boolean
}

export type WonActions = { next: () => void; replay: () => void; levels: () => void; double: () => void; shop: () => void }

function nextLookButton({ copy }: Pane, look: Item, coins: number, openShop: () => void) {
  const button = actionButton('', openShop)
  button.classList.add('next-look')
  button.dataset.action = 'shop'
  const name = document.createElement('span')
  name.textContent = copy('nextLook', { name: copy(lookNames[look.id]) })
  const amount = document.createElement('span')
  amount.textContent = copy('nextLookCoins', { count: coins, price: look.price })
  const bar = document.createElement('progress')
  bar.max = look.price
  bar.value = Math.min(coins, look.price)
  bar.setAttribute('aria-hidden', 'true')
  button.append(name, ' ', amount, bar)
  return button
}

export function renderWon(pane: Pane, result: WonResult, actions: WonActions) {
  const { copy, details, add } = pane
  const rating = starRating(result.stars, result.starCount, copy('stars', { count: result.stars }))
  rating.classList.add('result-stars')
  details.append(
    rating,
    paragraph(copy('moves', { count: result.moves })),
    paragraph(copy('streakResult', { count: result.streak }), 'result-streak'),
  )
  if (result.earnedCoins > 0) details.append(paragraph(copy('coinsEarned', { count: result.earnedCoins }), 'result-coins'))
  if (result.doubledCoins > 0) details.append(paragraph(copy('coinsDoubled', { count: result.doubledCoins }), 'result-coins'))
  if (result.videoFailed) details.append(alertText(copy('videoUnavailable')))
  if (result.chestCoins !== undefined) {
    details.append(paragraph(copy('chestOpened', { count: result.chestCoins }), 'result-chest'))
  } else if (result.levelsToChest !== undefined) {
    details.append(paragraph(copy('nextChest', { count: result.levelsToChest }), 'result-next-chest'))
  }
  if (result.nextLook) details.append(nextLookButton(pane, result.nextLook, result.coins, actions.shop))
  if (result.confetti) details.parentElement?.append(confetti())
  if (result.hasNext) add('next', actions.next, true)
  add('replay', actions.replay, !result.hasNext)
  if (result.doubling !== undefined) {
    const video = add('doubleCoins', actions.double)
    video.textContent = copy('doubleCoins', { count: result.doubling })
    addVideoIcon(video)
  }
  add('levels', actions.levels)
}
