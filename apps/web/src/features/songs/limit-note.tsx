import type { ReactNode } from 'react'

import styles from './limit-note.module.css'

export function LimitNote({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>
}
