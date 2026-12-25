import type { ReactNode } from 'react'

import { BlueBackdrop } from './blue-backdrop'
import styles from './centered-page.module.css'

type CenteredPageProps = {
  logo?: ReactNode
  children: ReactNode
}

export function CenteredPage({ logo, children }: CenteredPageProps) {
  return (
    <div className={styles.page}>
      <BlueBackdrop dimmed />

      <header>{logo}</header>

      <main className={styles.content}>{children}</main>
    </div>
  )
}
