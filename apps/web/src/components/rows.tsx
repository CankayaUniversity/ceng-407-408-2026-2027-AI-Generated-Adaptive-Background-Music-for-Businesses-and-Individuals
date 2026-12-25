import type { ReactNode } from 'react'

import styles from './rows.module.css'

type RowsProps = {
  label?: string
  children: ReactNode
}

export function Rows({ label, children }: RowsProps) {
  return (
    <ul className={styles.rows} aria-label={label}>
      {children}
    </ul>
  )
}
