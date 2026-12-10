import { paragraph, starRating } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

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
  // The coins of a chest this win opened, or the levels left to the next one; neither after the last chest.
  chestCoins?: number
  levelsToChest?: number
  hasNext: boolean
  confetti: boolean
}

export type WonActions = { next: () => void; replay: () => void; levels: () => void }

export function renderWon({ copy, details, add }: Pane, result: WonResult, actions: WonActions) {
  const rating = starRating(result.stars, result.starCount, copy('stars', { count: result.stars }))
  rating.classList.add('result-stars')
  details.append(
    rating,
    paragraph(copy('moves', { count: result.moves })),
    paragraph(copy('streakResult', { count: result.streak }), 'result-streak'),
  )
  if (result.chestCoins !== undefined) {
    details.append(paragraph(copy('chestOpened', { count: result.chestCoins }), 'result-chest'))
  } else if (result.levelsToChest !== undefined) {
    details.append(paragraph(copy('nextChest', { count: result.levelsToChest }), 'result-next-chest'))
  }
  if (result.confetti) details.parentElement?.append(confetti())
  if (result.hasNext) add('next', actions.next, true)
  add('replay', actions.replay, !result.hasNext)
  add('levels', actions.levels)
}
