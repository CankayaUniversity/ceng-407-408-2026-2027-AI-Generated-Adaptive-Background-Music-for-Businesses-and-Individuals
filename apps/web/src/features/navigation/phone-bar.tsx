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

      <NavLink page="notifications" label={text('notifications')} className={styles.link} />
    </header>
  )
}
