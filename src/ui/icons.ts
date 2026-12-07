export type IconName = 'home' | 'soundOn' | 'soundOff' | 'settings' | 'pause' | 'undo' | 'restart' | 'hint' | 'close' | 'back'

// Eight teeth around the hub, drawn as one outline so the gear strokes like the other icons.
function gearOutline() {
  const points: string[] = []
  for (let step = 0; step < 32; step++) {
    const angle = (step / 32) * Math.PI * 2
    const radius = step % 4 < 2 ? 9.5 : 7.2
    points.push(`${(12 + radius * Math.sin(angle)).toFixed(2)} ${(12 - radius * Math.cos(angle)).toFixed(2)}`)
  }
  return `M${points.join('L')}Z`
}

const speaker = '<path d="M3.5 9.5h3.8L12 5.5v13l-4.7-4H3.5Z"/>'
const shapes: Record<IconName, string> = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h5v-5.5h3V20h5V10"/>',
  soundOn: `${speaker}<path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>`,
  soundOff: `${speaker}<path d="m16 9.5 5 5"/><path d="m21 9.5-5 5"/>`,
  settings: `<path d="${gearOutline()}"/><circle cx="12" cy="12" r="3"/>`,
  pause: '<path d="M8.5 5v14"/><path d="M15.5 5v14"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  restart: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/>',
  hint: '<path d="M9.5 18h5"/><path d="M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z"/>',
  close: '<path d="m6 6 12 12"/><path d="M18 6 6 18"/>',
  back: '<path d="M19 12H5.5"/><path d="m11 6-6 6 6 6"/>',
}

export function icon(name: IconName) {
  const graphic = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  graphic.setAttribute('class', 'icon')
  graphic.setAttribute('viewBox', '0 0 24 24')
  graphic.setAttribute('aria-hidden', 'true')
  graphic.dataset.icon = name
  graphic.innerHTML = shapes[name]
  return graphic
}

// A square button that shows only its icon; the label is its accessible name and tooltip.
export function iconButton(name: IconName, label: string, action: () => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'icon-button'
  button.setAttribute('aria-label', label)
  button.title = label
  button.append(icon(name))
  button.addEventListener('click', action)
  return button
}

// An action with its icon above or beside a visible label, which is also its accessible name.
export function labeledIconButton(name: IconName, label: string, action: () => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'action icon-action'
  const text = document.createElement('span')
  text.className = 'icon-action-label'
  text.textContent = label
  button.append(icon(name), text)
  button.addEventListener('click', action)
  return button
}
