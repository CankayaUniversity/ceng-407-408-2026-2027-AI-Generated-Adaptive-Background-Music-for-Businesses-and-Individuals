import type { ReactNode } from 'react'

import styles from './plain-card.module.css'

export function PlainCard({ children }: { children: ReactNode }) {
  return <div className={styles.card}>{children}</div>
}
