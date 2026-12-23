'use client'

import { useTranslations } from 'next-intl'

import { Logo } from '@/components/logo'

import { NavLink } from './nav-link'
import { notifications } from './pages'
import styles from './phone-bar.module.css'

export function PhoneBar() {
  const text = useTranslations('navigation')

  return (
    <header className={styles.bar}>
      <Logo />

      <NavLink page={notifications} label={text('notifications')} className={styles.link} />
    </header>
  )
}
