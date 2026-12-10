import type { MessageKey } from '../i18n/index.ts'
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

// What a screen gets to fill its window with: the text above and the row of actions below.
export type Pane = {
  copy: Copy
  details: HTMLElement
  add: (key: MessageKey, handler: () => void, primary?: boolean) => HTMLButtonElement
}

export function paragraph(text: string, className = '') {
  const element = document.createElement('p')
  element.className = className
  element.textContent = text
  return element
}

export function alertText(text: string) {
  const element = paragraph(text)
  element.setAttribute('role', 'alert')
  return element
}

export function addVideoIcon(button: HTMLButtonElement) {
  const icon = document.createElement('span')
  icon.setAttribute('aria-hidden', 'true')
  icon.className = 'video-icon'
  button.prepend(icon)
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
