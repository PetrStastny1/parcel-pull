import type { Language } from '../../i18n/index.ts'
import { segments, switchRow } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

// `vibration` is missing on devices that cannot vibrate.
export type Settings = { music: boolean; sound: boolean; vibration?: boolean; reduceMotion: boolean; language: Language }

export type SettingsActions = {
  setMusic: (enabled: boolean) => void
  setSound: (enabled: boolean) => void
  setVibration: (enabled: boolean) => void
  setReduceMotion: (enabled: boolean) => void
  setLanguage: (language: Language) => void
  newGame: () => void
}

export function renderSettings({ copy, details }: Pane, settings: Settings, actions: SettingsActions) {
  const rows = document.createElement('div')
  rows.className = 'rows'
  rows.append(
    switchRow(copy('music'), settings.music, actions.setMusic),
    switchRow(copy('sounds'), settings.sound, actions.setSound),
  )
  if (settings.vibration !== undefined) rows.append(switchRow(copy('vibration'), settings.vibration, actions.setVibration))
  rows.append(switchRow(copy('reduceMotion'), settings.reduceMotion, actions.setReduceMotion))

  const language = document.createElement('div')
  language.className = 'rows-line'
  const name = document.createElement('span')
  name.textContent = copy('language')
  language.append(name, segments<Language>(
    [{ value: 'cs', label: copy('languageCzech'), lang: 'cs' }, { value: 'en', label: copy('languageEnglish'), lang: 'en' }],
    settings.language,
    actions.setLanguage,
    copy('language'),
  ))

  const newGame = document.createElement('button')
  newGame.type = 'button'
  newGame.className = 'rows-line rows-danger'
  newGame.dataset.action = 'newGame'
  newGame.textContent = `${copy('newGame')}…`
  newGame.addEventListener('click', actions.newGame)
  rows.append(language, newGame)
  details.append(rows)
}
