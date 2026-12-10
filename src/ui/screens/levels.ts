import { actionButton, starRating } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

// The Lucide "lock" outline icon, used under the ISC and MIT licenses in THIRD_PARTY_NOTICES.md.
// The minified build drops source comments, so the notice travels inside the markup string.
const lockNotice = '<!-- Lucide "lock" icon (lucide v1.8.0). Copyright (c) 2026 Lucide Icons and Contributors, ISC License. ' +
  'Derived from Feather, Copyright (c) 2013-present Cole Bemis, MIT License. Full texts: THIRD_PARTY_NOTICES.md. -->'

function lockIcon() {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  icon.setAttribute('class', 'lock-icon')
  icon.setAttribute('viewBox', '0 0 24 24')
  icon.innerHTML = lockNotice + '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
  return icon
}

export type LevelEntry = { id: number; stars: number; open: boolean; upcoming: boolean }

export function renderLevels({ copy, details }: Pane, entries: readonly LevelEntry[], enter: (id: number) => void) {
  const grid = document.createElement('div')
  grid.className = 'level-grid'
  for (const { id, stars, open, upcoming } of entries) {
    const button = actionButton(String(id), () => enter(id))
    button.disabled = !open
    button.dataset.level = String(id)
    button.setAttribute('aria-label', copy(open ? 'levelEntry' : 'lockedLevel', { count: id, stars }))
    const score = open ? starRating(stars, 3, copy('stars', { count: stars })) : lockIcon()
    score.setAttribute('aria-hidden', 'true')
    button.append(score)
    if (upcoming) {
      button.classList.add('upcoming-level')
      button.setAttribute('aria-current', 'step')
    }
    grid.append(button)
  }
  details.append(grid)
}
