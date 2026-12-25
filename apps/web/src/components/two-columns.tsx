import { clsx } from 'clsx'
import type { ReactNode } from 'react'

import styles from './two-columns.module.css'

type TwoColumnsProps = {
  heights?: 'top' | 'equal'
  children: ReactNode
}

export function TwoColumns({ heights = 'top', children }: TwoColumnsProps) {
  return <div className={clsx(styles.columns, styles[heights])}>{children}</div>
}
