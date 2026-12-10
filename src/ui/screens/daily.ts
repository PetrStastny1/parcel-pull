import { addVideoIcon, alertText } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

export type DailyOffer = { today: number; rewards: readonly number[]; canDouble: boolean; adFailed: boolean }

export function renderDaily(
  { copy, details, add }: Pane,
  { today, rewards, canDouble, adFailed }: DailyOffer,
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
    if (state === 'today') tile.setAttribute('aria-current', 'date')
    tile.setAttribute('aria-label', copy(state === 'claimed' ? 'dailyDayClaimed' : chest ? 'dailyChestDay' : 'dailyDay', { count: day, coins }))
    const label = document.createElement('span')
    label.className = 'daily-label'
    label.textContent = copy('dailyDayShort', { count: day })
    const symbol = document.createElement('span')
    symbol.className = chest ? 'daily-chest' : 'daily-coin'
    const amount = document.createElement('span')
    amount.className = 'daily-amount'
    amount.textContent = String(coins)
    for (const part of [label, symbol, amount]) part.setAttribute('aria-hidden', 'true')
    tile.append(label, symbol, amount)
    if (state === 'claimed') {
      const check = document.createElement('span')
      check.className = 'daily-check'
      check.setAttribute('aria-hidden', 'true')
      check.textContent = '✓'
      tile.append(check)
    }
    row.append(tile)
  })
  details.append(row)
  if (adFailed) details.append(alertText(copy('videoUnavailable')))
  add('claimDaily', actions.claim, true)
  if (canDouble) addVideoIcon(add('doubleDaily', actions.double))
}
