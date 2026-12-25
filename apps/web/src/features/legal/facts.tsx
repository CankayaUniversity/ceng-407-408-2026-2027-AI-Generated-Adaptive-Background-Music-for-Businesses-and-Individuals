import type { ReactNode } from 'react'

import styles from './facts.module.css'

type Fact = {
  name: string
  value: ReactNode
}

type FactsProps = {
  facts: Fact[]
}

export function Facts({ facts }: FactsProps) {
  return (
    <dl className={styles.facts}>
      {facts.map(({ name, value }) => (
        <div key={name} className={styles.fact}>
          <dt className={styles.name}>{name}</dt>

          <dd className={styles.value}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
