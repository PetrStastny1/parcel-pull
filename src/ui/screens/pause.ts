import type { Pane } from '../dialog.ts'

export function renderPause({ add }: Pane, actions: { resume: () => void; levels: () => void; settings: () => void }) {
  add('resume', actions.resume, true)
  add('levels', actions.levels)
  add('settings', actions.settings)
}
