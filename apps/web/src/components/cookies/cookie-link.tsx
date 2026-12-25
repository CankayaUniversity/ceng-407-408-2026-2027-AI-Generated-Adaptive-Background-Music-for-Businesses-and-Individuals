import Link from 'next/link'
import { useTranslations } from 'next-intl'

import styles from './cookie-link.module.css'

export function CookieLink() {
  const text = useTranslations('cookies')

  return (
    <Link className={styles.link} href="/privacy#cookies" target="_blank">
      {text('details')}
    </Link>
  )
}
