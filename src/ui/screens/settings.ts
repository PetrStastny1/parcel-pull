import type { Language } from '../../i18n/index.ts'
import type { Copy } from '../../game/render/board.ts'
import type { Pane } from '../dialog.ts'

function labeledControl(label: string, control: HTMLElement) {
  const row = document.createElement('label')
  row.className = 'setting-row'
  row.append(label, control)
  return row
}

function languageSelect(language: Language, copy: Copy, change: (language: Language) => void) {
  const select = document.createElement('select')
  select.append(new Option(copy('languageEnglish'), 'en'), new Option(copy('languageCzech'), 'cs'))
  select.options[0].lang = 'en'
  select.options[1].lang = 'cs'
  select.value = language
  select.addEventListener('change', () => change(select.value === 'cs' ? 'cs' : 'en'))
  return select
}

function toggle(checked: boolean, change: (checked: boolean) => void) {
  const input = document.createElement('input')
  input.type = 'checkbox'
  input.className = 'switch'
  input.checked = checked
  input.addEventListener('change', () => change(input.checked))
  return input
}

// `vibration` is missing on devices that cannot vibrate.
export type Settings = { music: boolean; sound: boolean; vibration?: boolean; language: Language }

export type SettingsActions = {
  setMusic: (enabled: boolean) => void
  setSound: (enabled: boolean) => void
  setVibration: (enabled: boolean) => void
  setLanguage: (language: Language) => void
  close: () => void
}

export function renderSettings({ copy, details, add }: Pane, settings: Settings, actions: SettingsActions) {
  details.append(
    labeledControl(copy('music'), toggle(settings.music, actions.setMusic)),
    labeledControl(copy('sounds'), toggle(settings.sound, actions.setSound)),
  )
  if (settings.vibration !== undefined) {
    details.append(labeledControl(copy('vibration'), toggle(settings.vibration, actions.setVibration)))
  }
  details.append(labeledControl(copy('language'), languageSelect(settings.language, copy, actions.setLanguage)))
  add('close', actions.close, true)
}
