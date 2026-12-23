'use client'

import { useTranslations } from 'next-intl'

import { NavLink } from './nav-link'
import * as pages from './pages'
import styles from './phone-tabs.module.css'

const tabs = [
  { page: pages.home, label: 'home' },
  { page: pages.search, label: 'search' },
  { page: pages.mood, label: 'moodShort' },
  { page: pages.create, label: 'create' },
  { page: pages.library, label: 'library' },
] as const

export function PhoneTabs() {
  const text = useTranslations('navigation')

  return (
    <nav className={styles.tabs} aria-label={text('label')}>
      {tabs.map(({ page, label }) => (
        <NavLink key={page.name} page={page} label={text(label)} className={styles.tab} />
      ))}
    </nav>
  )
}
