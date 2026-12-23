'use client'

import { useTranslations } from 'next-intl'

import { Logo } from '@/components/logo'

import { NavLink } from './nav-link'
import * as pages from './pages'
import styles from './sidebar.module.css'

const listenPages = [
  pages.home,
  pages.search,
  pages.explore,
  pages.library,
  pages.history,
  pages.notifications,
]

const createPages = [pages.create, pages.mood]

export function Sidebar() {
  const text = useTranslations('navigation')

  return (
    <nav className={styles.sidebar} aria-label={text('label')}>
      <div className={styles.logo}>
        <Logo />
      </div>

      <div className={styles.group}>
        {listenPages.map((page) => (
          <NavLink key={page.name} page={page} label={text(page.name)} className={styles.link} />
        ))}
      </div>

      <h2 className={styles.heading}>{text('createHeading')}</h2>

      <div className={styles.group}>
        {createPages.map((page) => (
          <NavLink key={page.name} page={page} label={text(page.name)} className={styles.link} />
        ))}
      </div>
    </nav>
  )
}
