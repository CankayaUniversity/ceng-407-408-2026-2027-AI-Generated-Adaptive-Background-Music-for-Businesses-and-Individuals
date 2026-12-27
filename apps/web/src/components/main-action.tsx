import type { ReactNode } from 'react'

import styles from './main-action.module.css'

export function MainAction({ children }: { children: ReactNode }) {
  return <div className={styles.action}>{children}</div>
}
