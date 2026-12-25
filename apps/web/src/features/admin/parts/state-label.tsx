import {
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline'
import { clsx } from 'clsx'

import styles from './state-label.module.css'

const icons = {
  good: CheckCircleIcon,
  waiting: ClockIcon,
  warning: ExclamationTriangleIcon,
  bad: XCircleIcon,
}

export type StateLook = keyof typeof icons

type StateLabelProps = {
  look: StateLook
  children: string
}

export function StateLabel({ look, children }: StateLabelProps) {
  const Icon = icons[look]

  return (
    <span className={clsx(styles.state, styles[look])}>
      <Icon aria-hidden="true" />

      {children}
    </span>
  )
}
