import { icon } from '../icons.ts'
import type { IconName } from '../icons.ts'
import type { Pane } from '../dialog.ts'

export type PauseState = { music: boolean; sound: boolean }
export type PauseActions = {
  resume: () => void
  levels: () => void
  home: () => void
  settings: () => void
  setMusic: (enabled: boolean) => void
  setSound: (enabled: boolean) => void
}

// A tool that is on or off; off is pale and struck through.
function toggleTool(name: IconName, label: string, on: boolean, change: (enabled: boolean) => void) {
  const tool = document.createElement('button')
  tool.type = 'button'
  tool.className = 'tool'
  tool.setAttribute('aria-pressed', String(on))
  const picture = document.createElement('span')
  picture.className = 'tool-icon'
  picture.append(icon(name))
  const text = document.createElement('span')
  text.textContent = label
  tool.append(picture, text)
  tool.addEventListener('click', () => {
    const next = tool.getAttribute('aria-pressed') !== 'true'
    tool.setAttribute('aria-pressed', String(next))
    change(next)
  })
  return tool
}

export function renderPause({ copy, actions, add }: Pane, state: PauseState, handlers: PauseActions) {
  const resume = add('continue', handlers.resume, true)
  resume.append(icon('play'))
  const tools = document.createElement('div')
  tools.className = 'dialog-tools'
  const settings = add('settings', handlers.settings)
  settings.className = 'tool'
  settings.replaceChildren(icon('settings'), copy('settings'))
  tools.append(
    toggleTool('music', copy('music'), state.music, handlers.setMusic),
    toggleTool(state.sound ? 'soundOn' : 'soundOff', copy('sounds'), state.sound, handlers.setSound),
    settings,
  )
  const pair = document.createElement('div')
  pair.className = 'dialog-pair'
  const levels = add('levels', handlers.levels)
  levels.prepend(icon('levels'))
  const home = add('home', handlers.home)
  home.prepend(icon('home'))
  pair.append(levels, home)
  actions.append(tools, pair)
}
