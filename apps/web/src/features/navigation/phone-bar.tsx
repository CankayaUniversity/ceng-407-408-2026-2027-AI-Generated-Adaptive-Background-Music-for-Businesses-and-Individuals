'use client'

import { useTranslations } from 'next-intl'

import { LogoLink } from '@/components/logo-link'

import { NavLink } from './nav-link'
import styles from './phone-bar.module.css'

export function PhoneBar() {
  const text = useTranslations('pages')

  return (
    <header className={styles.bar}>
      <LogoLink />

      <div className={styles.links}>
        <NavLink page="notifications" label={text('notifications')} className={styles.link} />

        <NavLink page="profile" label={text('profile')} className={styles.link} />
      </div>
    </header>
  )
}
