import { paragraph } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

// The green button is always the safe one and holds the first focus.
export function renderLeave({ copy, details, add }: Pane, actions: { leave: () => void; stay: () => void }) {
  details.append(paragraph(copy('leaveDetail')))
  add('stay', actions.stay, true)
  add('leave', actions.leave)
}

export function renderNewGame({ copy, details, add }: Pane, actions: { startOver: () => void; cancel: () => void }) {
  details.append(paragraph(copy('newGameDetail')))
  add('cancel', actions.cancel, true)
  add('startOver', actions.startOver).classList.add('danger')
}
