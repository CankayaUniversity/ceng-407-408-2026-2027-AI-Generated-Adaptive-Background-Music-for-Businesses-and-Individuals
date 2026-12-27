import Link from 'next/link'
import { useTranslations } from 'next-intl'

import styles from './section-links.module.css'

export function SectionLinks() {
  const text = useTranslations('landing')

  return (
    <nav className={styles.links} aria-label={text('menu')}>
      <Link href="/#how">{text('howItWorks')}</Link>

      <Link href="/#venues">{text('venues.link')}</Link>

      <Link href="/#questions">{text('questions.link')}</Link>
    </nav>
  )
}
