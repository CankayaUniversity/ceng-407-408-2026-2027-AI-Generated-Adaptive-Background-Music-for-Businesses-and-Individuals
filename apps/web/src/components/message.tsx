import { clsx } from 'clsx'

import { Button } from './button'
import styles from './message.module.css'

export type MessageAction = {
  label: string
  onSelect: () => void
}

type MessageProps = {
  message: string
  isProblem?: boolean
  action?: MessageAction
}

export function Message({ message, isProblem = false, action }: MessageProps) {
  return (
    <div className={styles.message}>
      <p className={clsx(isProblem && styles.problem)}>{message}</p>

      {action && <Button onClick={action.onSelect}>{action.label}</Button>}
    </div>
  )
}
