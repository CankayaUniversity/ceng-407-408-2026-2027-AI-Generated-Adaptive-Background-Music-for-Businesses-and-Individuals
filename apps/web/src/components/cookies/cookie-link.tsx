import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { legalLinks } from '@/lib/legal-links'

import styles from './cookie-link.module.css'

export function CookieLink() {
  const text = useTranslations('cookies')

  return (
    <Link className={styles.link} href={legalLinks.cookies} target="_blank">
      {text('details')}
    </Link>
  )
}
