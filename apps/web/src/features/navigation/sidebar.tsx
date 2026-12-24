'use client'

import { useTranslations } from 'next-intl'

import { LogoLink } from '@/components/logo-link'

import { NavLink } from './nav-link'
import styles from './sidebar.module.css'

const listenPages = [
  'home',
  'search',
  'explore',
  'library',
  'history',
  'notifications',
  'profile',
] as const

const createPages = ['create', 'mood'] as const

export function Sidebar() {
  const text = useTranslations()

  return (
    <nav className={styles.sidebar} aria-label={text('navigation.label')}>
      <div className={styles.logo}>
        <LogoLink />
      </div>

      <div className={styles.group}>
        {listenPages.map((page) => (
          <NavLink key={page} page={page} label={text(`pages.${page}`)} className={styles.link} />
        ))}
      </div>

      <h2 className={styles.heading}>{text('navigation.createHeading')}</h2>

      <div className={styles.group}>
        {createPages.map((page) => (
          <NavLink key={page} page={page} label={text(`pages.${page}`)} className={styles.link} />
        ))}
      </div>
    </nav>
  )
}
