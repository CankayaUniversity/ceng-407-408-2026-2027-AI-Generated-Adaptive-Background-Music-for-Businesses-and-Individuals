'use client'

import { clsx } from 'clsx'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { useOpenedMedia } from '@/lib/opened-media'

import { drawCover, type CoverSong } from '../cover-art/draw-cover'

import { BackButton } from './back-button'
import { OpenedCover } from './opened-cover'
import styles from './page-hero.module.css'

type PageHeroProps = {
  showBack?: boolean
  kind: string
  title: string
  washOf?: CoverSong
  picture: ReactNode
  isRound?: boolean
  details?: ReactNode
  children?: ReactNode
}

const longTitle = 26

function writeWash(song: CoverSong): string {
  const { light, dark } = drawCover(song).wash

  return `linear-gradient(light-dark(${light}, ${dark}), transparent)`
}

export function PageHero({
  showBack = false,
  kind,
  title,
  washOf,
  picture,
  isRound = false,
  details,
  children,
}: PageHeroProps) {
  const isOpened = useOpenedMedia()?.address === usePathname()

  return (
    <header className={styles.hero} data-media-header>
      <div
        className={styles.wash}
        style={washOf && { background: writeWash(washOf) }}
        aria-hidden="true"
      />

      {showBack && <BackButton />}

      <OpenedCover isOpened={isOpened}>
        <div className={clsx(styles.picture, isRound && styles.round)}>{picture}</div>
      </OpenedCover>

      <div className={styles.texts}>
        <p className={styles.kind}>{kind}</p>

        <h1 className={clsx(styles.title, title.length > longTitle && styles.long)}>{title}</h1>

        {details}
      </div>

      {children && <div className={styles.actions}>{children}</div>}
    </header>
  )
}
