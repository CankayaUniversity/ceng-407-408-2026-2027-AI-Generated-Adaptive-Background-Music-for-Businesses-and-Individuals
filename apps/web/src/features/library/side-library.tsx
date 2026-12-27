'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { MovingLibrary } from '@/components/moving-icon/page-icons'
import { useMe } from '@/lib/session/session-provider'

import { LibraryInvitation } from './library-invitation'
import styles from './side-library.module.css'
import { SidePlaylists } from './side-playlists'

export function SideLibrary({ newPlaylist }: { newPlaylist: ReactNode }) {
  const text = useTranslations()
  const isVisitor = useMe() === null

  return (
    <section className={styles.library} aria-label={text('pages.library')}>
      <header className={styles.header}>
        <Link className={styles.heading} href="/library">
          <MovingLibrary />

          <span>{text('pages.library')}</span>
        </Link>

        {!isVisitor && newPlaylist}
      </header>

      {isVisitor ? <LibraryInvitation /> : <SidePlaylists />}
    </section>
  )
}
