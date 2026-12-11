import { alertText } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

export function renderLoadFailed({ copy, details, add }: Pane, actions: { retry: () => void; home: () => void }) {
  details.append(alertText(copy('levelLoadFailedDetail')))
  add('retry', actions.retry, true)
  add('home', actions.home)
}
