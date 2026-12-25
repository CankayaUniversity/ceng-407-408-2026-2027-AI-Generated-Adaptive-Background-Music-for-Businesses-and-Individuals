import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { CookieSettings } from '@/components/cookies/cookie-settings'
import { LanguageSwitch } from '@/components/language-switch'

import styles from './footer.module.css'

export function Footer() {
  const text = useTranslations('landing.footer')
  const pages = useTranslations('pages')

  return (
    <footer className={styles.footer}>
      <p>{text('project')}</p>

      <nav className={styles.links} aria-label={text('menu')}>
        <Link href="/terms">{pages('terms')}</Link>

        <Link href="/privacy">{pages('privacy')}</Link>

        <CookieSettings className={styles.preferences} />
      </nav>

      <LanguageSwitch />
    </footer>
  )
}
