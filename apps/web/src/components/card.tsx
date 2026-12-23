import type { ReactNode } from 'react'

import styles from './card.module.css'

type CardProps = {
  title: string
  icon?: ReactNode
  description?: string
  children: ReactNode
}

export function Card({ title, icon, description, children }: CardProps) {
  return (
    <section className={styles.card}>
      <header>
        <h2 className={styles.title}>
          {icon}

          {title}
        </h2>

        {description && <p className={styles.description}>{description}</p>}
      </header>

      {children}
    </section>
  )
}
