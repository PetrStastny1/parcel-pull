import { addCost, addVideoIcon } from '../dialog.ts'
import type { Pane } from '../dialog.ts'
import { icon } from '../icons.ts'
import { glassLook } from '../images.ts'

export type DailyOffer = { today: number; rewards: readonly number[]; canDouble: boolean }

export function renderDaily(
  { copy, details, add }: Pane,
  { today, rewards, canDouble }: DailyOffer,
  actions: { claim: () => void; double: () => void },
) {
  const row = document.createElement('ol')
  row.className = 'daily-row'
  rewards.forEach((coins, index) => {
    const day = index + 1
    const tile = document.createElement('li')
    tile.className = 'daily-day'
    const chest = day === rewards.length
    const state = day < today ? 'claimed' : day === today ? 'today' : 'upcoming'
    tile.dataset.state = state
    if (chest) tile.dataset.chest = ''
    if (state === 'today') tile.setAttribute('aria-current', 'date')
    tile.setAttribute('aria-label', copy(state === 'claimed' ? 'dailyDayClaimed' : chest ? 'dailyChestDay' : 'dailyDay', { count: day, coins }))
    const label = document.createElement('span')
    label.className = 'daily-label'
    label.textContent = copy('dailyDayShort', { count: day })
    const text = document.createElement('span')
    text.className = 'daily-text'
    text.append(label)
    tile.append(text)
    if (state === 'claimed') {
      text.append(icon('check'))
    } else {
      const amount = document.createElement('b')
      amount.className = 'daily-amount'
      const coin = document.createElement('span')
      coin.className = 'coin'
      amount.append(coin, String(coins))
      text.append(amount)
      if (chest) {
        const picture = document.createElement('img')
        picture.className = 'daily-chest'
        picture.alt = ''
        picture.src = glassLook.chest(false)
        tile.prepend(picture)
      }
    }
    for (const part of tile.children) part.setAttribute('aria-hidden', 'true')
    row.append(tile)
  })
  details.append(row)
  const reward = rewards[today - 1]
  addCost(add('claimDaily', actions.claim, true), reward)
  if (canDouble) {
    const double = add('doubleDaily', actions.double)
    double.textContent = copy('doubleDaily', { count: reward * 2 })
    addVideoIcon(double)
  }
}
