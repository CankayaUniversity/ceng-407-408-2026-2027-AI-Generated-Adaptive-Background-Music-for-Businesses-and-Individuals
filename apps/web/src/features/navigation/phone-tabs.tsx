'use client'

import { useTranslations } from 'next-intl'

import { NavLink } from './nav-link'
import styles from './phone-tabs.module.css'

const tabs = [
  { page: 'home', label: 'pages.home' },
  { page: 'search', label: 'pages.search' },
  { page: 'mood', label: 'navigation.moodShort' },
  { page: 'create', label: 'pages.create' },
  { page: 'library', label: 'pages.library' },
] as const

export function PhoneTabs() {
  const text = useTranslations()

  return (
    <nav data-phone-tabs className={styles.tabs} aria-label={text('navigation.label')}>
      {tabs.map(({ page, label }) => (
        <NavLink key={page} page={page} label={text(label)} className={styles.tab} />
      ))}
    </nav>
  )
}
