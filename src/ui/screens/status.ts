import { alertText } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

// The loading and the ad windows show only their heading.
export function renderLoadFailed({ copy, details, add }: Pane, actions: { retry: () => void; levels: () => void }) {
  details.append(alertText(copy('levelLoadFailedDetail')))
  add('retry', actions.retry, true)
  add('levels', actions.levels)
}
