import type { ReactNode } from 'react'

import styles from './form-actions.module.css'

type FormActionsProps = {
  note?: string | undefined
  children: ReactNode
}

export function FormActions({ note, children }: FormActionsProps) {
  return (
    <div className={styles.actions}>
      {children}

      {note && <span className={styles.note}>{note}</span>}
    </div>
  )
}
