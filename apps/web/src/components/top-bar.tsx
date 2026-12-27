import type { ReactNode } from 'react'

import { LogoLink } from './logo-link'
import styles from './top-bar.module.css'

type TopBarProps = {
  title?: ReactNode
  children: ReactNode
}

export function TopBar({ title, children }: TopBarProps) {
  return (
    <header className={styles.bar}>
      <div className={styles.start}>
        <LogoLink />

        {title && <span className={styles.title}>{title}</span>}
      </div>

      <div className={styles.end}>{children}</div>
    </header>
  )
}
