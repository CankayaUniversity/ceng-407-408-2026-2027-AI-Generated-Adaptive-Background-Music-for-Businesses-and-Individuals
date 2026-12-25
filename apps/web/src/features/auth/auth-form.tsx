import { useEffect, useRef, useState, type ReactNode } from 'react'

import styles from './auth-form.module.css'

type AuthFormProps = {
  isReady: boolean
  onSend: () => void
  onRefuse: () => void
  children: ReactNode
}

export function AuthForm({ isReady, onSend, onRefuse, children }: AuthFormProps) {
  const form = useRef<HTMLFormElement>(null)
  const [refusals, setRefusals] = useState(0)

  useEffect(() => {
    if (refusals > 0) {
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }
  }, [refusals])

  return (
    <form
      ref={form}
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()

        if (isReady) {
          onSend()
        } else {
          onRefuse()
          setRefusals(refusals + 1)
        }
      }}
    >
      {children}
    </form>
  )
}
