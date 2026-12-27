import type { ReactNode } from 'react'

import styles from './step-card.module.css'

export function StepCard({ children }: { children: ReactNode }) {
  return <section className={styles.card}>{children}</section>
}
