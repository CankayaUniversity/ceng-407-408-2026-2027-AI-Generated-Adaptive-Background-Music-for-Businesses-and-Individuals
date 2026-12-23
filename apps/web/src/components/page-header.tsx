import type { ReactNode } from 'react'

import styles from './page-header.module.css'

type PageHeaderProps = {
  title: string
  description?: string
  children?: ReactNode
}

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div>
        <h1 className={styles.title}>{title}</h1>

        {description && <p className={styles.description}>{description}</p>}
      </div>

      {children && <div className={styles.actions}>{children}</div>}
    </header>
  )
}
