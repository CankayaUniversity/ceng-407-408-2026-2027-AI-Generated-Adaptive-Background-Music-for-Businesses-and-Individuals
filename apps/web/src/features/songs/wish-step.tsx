import type { ReactNode } from 'react'

import styles from './wish-step.module.css'

type WishStepProps = {
  number: number
  title: string
  children: ReactNode
}

export function WishStep({ number, title, children }: WishStepProps) {
  return (
    <section className={styles.step}>
      <h3 className={styles.heading}>
        <span aria-hidden="true">{number}</span>

        {title}
      </h3>

      {children}
    </section>
  )
}
