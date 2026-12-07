import type { Language, MessageKey } from '../i18n/index.ts'
import type { Copy } from '../game/render/board.ts'
import { iconButton } from './icons.ts'

export function actionButton(label: string, action: () => void, primary = false) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = primary ? 'action primary' : 'action'
  button.textContent = label
  button.addEventListener('click', action)
  return button
}

export function labeledControl(label: string, control: HTMLElement) {
  const row = document.createElement('label')
  row.className = 'setting-row'
  row.append(label, control)
  return row
}

export function languageSelect(language: Language, copy: Copy, change: (language: Language) => void) {
  const select = document.createElement('select')
  select.append(new Option(copy('languageEnglish'), 'en'), new Option(copy('languageCzech'), 'cs'))
  select.options[0].lang = 'en'
  select.options[1].lang = 'cs'
  select.value = language
  select.addEventListener('change', () => change(select.value === 'cs' ? 'cs' : 'en'))
  return select
}

export function starRating(count: number, maximum: number, label: string) {
  const rating = document.createElement('div')
  rating.className = 'rating'
  rating.setAttribute('role', 'img')
  rating.setAttribute('aria-label', label)
  if (maximum > 3) {
    rating.textContent = `★ ${count} / ${maximum}`
    return rating
  }
  for (let index = 0; index < maximum; index++) {
    const star = document.createElement('span')
    star.className = index < count ? 'star' : 'star empty-stars'
    star.textContent = index < count ? '★' : '☆'
    star.style.setProperty('--order', String(index))
    rating.append(star)
  }
  return rating
}

// The Lucide "lock" outline icon, used under the ISC and MIT licenses in THIRD_PARTY_NOTICES.md.
// The minified build drops source comments, so the notice travels inside the markup string.
const lockNotice = '<!-- Lucide "lock" icon (lucide v1.8.0). Copyright (c) 2026 Lucide Icons and Contributors, ISC License. ' +
  'Derived from Feather, Copyright (c) 2013-present Cole Bemis, MIT License. Full texts: THIRD_PARTY_NOTICES.md. -->'

export function lockIcon() {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  icon.setAttribute('class', 'lock-icon')
  icon.setAttribute('viewBox', '0 0 24 24')
  icon.innerHTML = lockNotice + '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
  return icon
}

export function dialogContent(
  dialog: HTMLDialogElement,
  copy: Copy,
  title: MessageKey,
  values: Record<string, string | number>,
  { dismiss, back }: { dismiss?: () => void; back?: () => void } = {},
) {
  const heading = document.createElement('h1')
  heading.id = 'dialog-title'
  heading.textContent = copy(title, values)
  const details = document.createElement('div')
  details.className = 'dialog-details'
  const actions = document.createElement('div')
  actions.className = 'dialog-actions'
  dialog.toggleAttribute('data-dismissible', dismiss !== undefined)
  if (dismiss || back) {
    const header = document.createElement('div')
    header.className = 'dialog-header'
    if (back) {
      const previous = iconButton('back', copy('back'), back)
      previous.classList.add('dialog-back')
      header.append(previous)
    }
    header.append(heading)
    if (dismiss) {
      const close = iconButton('close', copy('close'), dismiss)
      close.classList.add('dialog-close')
      header.append(close)
    }
    dialog.replaceChildren(header, details, actions)
  } else {
    dialog.replaceChildren(heading, details, actions)
  }
  return { details, actions }
}
