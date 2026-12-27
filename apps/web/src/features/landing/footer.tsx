import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { complaintAddress, legalLinks } from '@/lib/legal-links'

import styles from './footer.module.css'
import { LegalMenu } from './legal-menu'

export function Footer() {
  const text = useTranslations('landing.footer')
  const pages = useTranslations('pages')
  const legal = useTranslations('legal')
  const app = useTranslations('app')

  const entries = [
    { href: legalLinks.terms, label: pages('terms') },
    { href: legalLinks.privacy, label: pages('privacy') },
    { href: legalLinks.cookies, label: pages('cookies') },
    { href: legalLinks.copyright, label: pages('copyright') },
    { href: legalLinks.imprint, label: pages('imprint') },
  ]

  return (
    <footer className={styles.footer}>
      <span className={styles.about} title={text('project')}>
        © {app('name')}
      </span>

      <nav className={styles.links} aria-label={text('menu')}>
        <div className={styles.wide}>
          {entries.map(({ href, label }) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
        </div>

        <div className={styles.compact}>
          <LegalMenu entries={entries} />
        </div>

        <Link href={complaintAddress}>{legal('complaint')}</Link>
      </nav>
    </footer>
  )
}
