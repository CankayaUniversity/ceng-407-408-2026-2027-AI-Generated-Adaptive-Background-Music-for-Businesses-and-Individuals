import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { LogoLink } from '@/components/logo-link'
import { LogoMark } from '@/components/logo-mark'

import styles from './top-bar.module.css'

export function TopBar() {
  const text = useTranslations('landing')

  return (
    <header className={styles.bar}>
      <LogoLink />

      <nav className={styles.links} aria-label={text('menu')}>
        <a href="#how">{text('steps.title')}</a>

        <a href="#venues">{text('venues.link')}</a>
      </nav>

      <ButtonLink href="/home" look="primary">
        <LogoMark />

        {text('open')}
      </ButtonLink>
    </header>
  )
}
