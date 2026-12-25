import type { Route } from 'next'
import Link from 'next/link'

import styles from './auth-form.module.css'

type OtherPageProps = {
  question: string
  href: Route
  label: string
}

export function OtherPage({ question, href, label }: OtherPageProps) {
  return (
    <p className={styles.line}>
      <span className={styles.question}>{question}</span>

      <Link className={styles.link} href={href}>
        {label}
      </Link>
    </p>
  )
}
