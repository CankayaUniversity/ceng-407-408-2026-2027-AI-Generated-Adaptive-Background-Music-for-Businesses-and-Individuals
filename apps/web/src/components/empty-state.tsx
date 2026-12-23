import type { ReactNode } from 'react'

import styles from './empty-state.module.css'

type EmptyStateProps = {
  title: string
  description: string
  icon?: ReactNode
  heading?: 'h1' | 'h2'
  look?: 'quiet'
  children?: ReactNode
}

export function EmptyState({
  title,
  description,
  icon,
  heading: Heading = 'h2',
  look,
  children,
}: EmptyStateProps) {
  return (
    <section className={[styles.card, look && styles[look]].join(' ')}>
      {icon}

      <Heading className={styles.title}>{title}</Heading>

      <p className={styles.description}>{description}</p>

      {children}
    </section>
  )
}
