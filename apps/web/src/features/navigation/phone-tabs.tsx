'use client'

import { useTranslations } from 'next-intl'

import { PageLink } from '@/components/page-link'

import { menuPages } from './pages'
import styles from './phone-tabs.module.css'

const tabs = [
  { page: 'home', label: 'pages.home' },
  { page: 'explore', label: 'pages.explore' },
  { page: 'create', label: 'pages.create' },
  { page: 'mood', label: 'navigation.moodShort' },
  { page: 'library', label: 'pages.library' },
] as const

export function PhoneTabs() {
  const text = useTranslations()

  return (
    <nav data-phone-tabs className={styles.tabs} aria-label={text('navigation.label')}>
      {tabs.map(({ page, label }) => (
        <PageLink
          key={page}
          page={menuPages[page]}
          label={text(label)}
          className={styles.tab}
          marker="phone tab"
        />
      ))}
    </nav>
  )
}
