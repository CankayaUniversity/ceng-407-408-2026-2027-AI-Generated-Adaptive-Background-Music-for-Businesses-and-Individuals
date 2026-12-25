import type { ReactNode } from 'react'

import styles from './auth-card.module.css'

type AuthCardProps = {
  title: string
  description?: string
  children?: ReactNode
}

export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <section className={styles.card}>
      <header>
        <h1 className={styles.title}>{title}</h1>

        {description && <p className={styles.description}>{description}</p>}
      </header>

      {children}
    </section>
  )
}
