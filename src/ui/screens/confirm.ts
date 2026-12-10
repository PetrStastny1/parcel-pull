import { paragraph } from '../dialog.ts'
import type { Pane } from '../dialog.ts'

export function renderLeave({ copy, details, add }: Pane, actions: { leave: () => void; stay: () => void }) {
  details.append(paragraph(copy('leaveDetail')))
  add('leave', actions.leave)
  add('stay', actions.stay, true)
}

export function renderNewGame({ copy, details, add }: Pane, actions: { startOver: () => void; cancel: () => void }) {
  details.append(paragraph(copy('newGameDetail')))
  add('startOver', actions.startOver)
  add('cancel', actions.cancel, true)
}
