import { useTranslations } from 'next-intl'

import styles from './section-links.module.css'

export function SectionLinks() {
  const text = useTranslations('landing')

  return (
    <nav className={styles.links} aria-label={text('menu')}>
      <a href="#how">{text('howItWorks')}</a>

      <a href="#venues">{text('venues.link')}</a>
    </nav>
  )
}
