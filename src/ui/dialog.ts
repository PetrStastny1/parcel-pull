import type { MessageKey } from '../i18n/index.ts'
import type { Copy } from '../game/render/board.ts'
import { icon, iconButton } from './icons.ts'
import type { IconName } from './icons.ts'

function button(className: string, action: () => void) {
  const element = document.createElement('button')
  element.type = 'button'
  element.className = className
  element.addEventListener('click', action)
  return element
}

// The main button is the only green one on a screen; every other action is glass.
export function actionButton(label: string, action: () => void, primary = false) {
  const element = button(primary ? 'action primary' : 'action', action)
  element.textContent = label
  return element
}

// "For a video": a glass button with the clapperboard, placed below the green one.
export function videoButton(label: string, action: () => void) {
  const element = actionButton(label, action)
  addVideoIcon(element)
  return element
}

// A glass tile with the icon above its label.
export function toolButton(name: IconName, label: string, action: () => void) {
  const element = button('tool', action)
  const text = document.createElement('span')
  text.textContent = label
  element.append(icon(name), text)
  return element
}

// A figure on glass: neither clickable nor reactive.
export function pill(text: string, name?: IconName) {
  const element = document.createElement('span')
  element.className = 'pill'
  if (name) element.append(icon(name))
  element.append(text)
  return element
}

// The whole row is the target; the switch inside is only the picture of its state.
export function switchRow(label: string, checked: boolean, change: (checked: boolean) => void) {
  const row = button('switch-row', () => {
    const next = row.getAttribute('aria-checked') !== 'true'
    row.setAttribute('aria-checked', String(next))
    change(next)
  })
  row.setAttribute('role', 'switch')
  row.setAttribute('aria-checked', String(checked))
  const text = document.createElement('span')
  text.textContent = label
  const knob = document.createElement('span')
  knob.className = 'switch-track'
  row.append(text, knob)
  return row
}

export function segments<Value extends string>(
  options: readonly { value: Value; label: string; lang?: string }[],
  selected: Value,
  choose: (value: Value) => void,
  label: string,
) {
  const group = document.createElement('div')
  group.className = 'segments'
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', label)
  for (const { value, label: text, lang } of options) {
    const segment = button('', () => {
      for (const other of group.children) other.setAttribute('aria-pressed', String(other === segment))
      choose(value)
    })
    segment.textContent = text
    if (lang) segment.lang = lang
    segment.setAttribute('aria-pressed', String(value === selected))
    group.append(segment)
  }
  return group
}

// Fills through scaleX; `from` lets a screen start from where the figure was before.
export function meter(part: number, from = part) {
  const track = document.createElement('div')
  track.className = 'meter'
  const fill = document.createElement('i')
  fill.style.setProperty('--part', String(from))
  track.append(fill)
  if (part !== from) requestAnimationFrame(() => requestAnimationFrame(() => fill.style.setProperty('--part', String(part))))
  return track
}

const toastDuration = 2400
let toastTimer: number | undefined

// A short message that blocks nothing.
export function showToast(text: string) {
  document.querySelector('.toast')?.remove()
  window.clearTimeout(toastTimer)
  const element = document.createElement('div')
  element.className = 'toast'
  element.setAttribute('role', 'status')
  element.textContent = text
  // A popover joins the top layer, so the message shows over an open window as well.
  // Browsers without popovers (Safari before 17, Chrome before 114) get it inside that window instead.
  if (typeof element.showPopover === 'function') {
    element.popover = 'manual'
    document.body.append(element)
    element.showPopover()
  } else {
    (document.querySelector('dialog[open]:not(.dialog-ghost)') ?? document.body).append(element)
  }
  toastTimer = window.setTimeout(() => element.remove(), toastDuration)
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
  actions: HTMLElement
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

// The price or reward in a button: the coin and the figure after the words.
export function addCost(target: HTMLButtonElement, amount: number) {
  const cost = document.createElement('span')
  cost.className = 'cost'
  const coin = document.createElement('span')
  coin.className = 'coin'
  coin.setAttribute('aria-hidden', 'true')
  cost.append(coin, String(amount))
  target.append(cost)
}

export function addVideoIcon(target: HTMLButtonElement) {
  const symbol = icon('video')
  symbol.classList.add('video-icon')
  target.classList.add('btn-video')
  target.prepend(symbol)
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
      close.dataset.action = 'close'
      header.append(close)
    }
    dialog.replaceChildren(header, details, actions)
  } else {
    dialog.replaceChildren(heading, details, actions)
  }
  return { details, actions }
}
