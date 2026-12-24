'use client'

import { useTranslations } from 'next-intl'

import { Logo } from '@/components/logo'

import { NavLink } from './nav-link'
import styles from './phone-bar.module.css'

export function PhoneBar() {
  const text = useTranslations('pages')

  return (
    <header className={styles.bar}>
      <Logo />

      <div className={styles.links}>
        <NavLink page="notifications" label={text('notifications')} className={styles.link} />

        <NavLink page="profile" label={text('profile')} className={styles.link} />
      </div>
    </header>
  )
}
