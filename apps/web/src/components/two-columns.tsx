import type { ReactNode } from 'react'

import styles from './two-columns.module.css'

type TwoColumnsProps = {
  children: ReactNode
}

export function TwoColumns({ children }: TwoColumnsProps) {
  return <div className={styles.columns}>{children}</div>
}
