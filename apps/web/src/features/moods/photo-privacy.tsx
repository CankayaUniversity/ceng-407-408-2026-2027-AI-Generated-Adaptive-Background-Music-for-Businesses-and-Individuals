import { ShieldCheckIcon } from '@heroicons/react/24/outline'
import type { ReactNode } from 'react'

import styles from './photo-privacy.module.css'

export function PhotoPrivacy({ children }: { children: ReactNode }) {
  return (
    <p className={styles.privacy}>
      <ShieldCheckIcon aria-hidden="true" />

      {children}
    </p>
  )
}
