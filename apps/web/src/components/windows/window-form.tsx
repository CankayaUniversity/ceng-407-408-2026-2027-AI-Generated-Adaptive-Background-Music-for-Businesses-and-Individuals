import type { ReactNode } from 'react'

import styles from './window-form.module.css'

type WindowFormProps = {
  onSend: () => void
  children: ReactNode
}

export function WindowForm({ onSend, children }: WindowFormProps) {
  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault()
        onSend()
      }}
    >
      {children}
    </form>
  )
}
