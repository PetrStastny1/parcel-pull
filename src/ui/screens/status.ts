import { paragraph } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

export function renderLoadFailed({ copy, details, add }: Pane, actions: { retry: () => void; home: () => void }) {
  details.append(paragraph(copy('levelLoadFailedDetail')))
  add('retry', actions.retry, true)
  add('home', actions.home)
}

// The waiting for an ad or a level: a turning wheel under the sentence that is the window's heading.
export function renderWaiting({ details }: Pane) {
  const spinner = document.createElement('div')
  spinner.className = 'spinner'
  spinner.setAttribute('aria-hidden', 'true')
  details.append(spinner)
}
