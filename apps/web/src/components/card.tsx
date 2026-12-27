import type { ReactNode } from 'react'

import styles from './card.module.css'

type CardProps = {
  plain?: boolean
  title: string
  icon?: ReactNode
  description?: string
  action?: ReactNode
  children: ReactNode
}

export function Card({ title, icon, description, action, children, plain }: CardProps) {
  return (
    <section className={plain ? styles.plain : styles.card}>
      <header className={styles.header}>
        <div>
          <h2 className={styles.title}>
            {icon}

            {title}
          </h2>

          {description && <p className={styles.description}>{description}</p>}
        </div>

        {action}
      </header>

      {children}
    </section>
  )
}
