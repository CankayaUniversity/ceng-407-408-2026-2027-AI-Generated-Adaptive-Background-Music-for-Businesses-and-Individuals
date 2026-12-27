import { clsx } from 'clsx'
import type { Route } from 'next'
import Link from 'next/link'
import { useId, type ReactNode } from 'react'

import type { Schema } from '@/lib/api/schema-type'
import { openMedia, useOpenedMedia } from '@/lib/opened-media'

import styles from './media-tile.module.css'
import { MediaTitle } from './media-title'
import { OpenedCover } from './opened-cover'

type MediaTileProps = {
  href: Route
  title: string
  details: string
  covers?: readonly Schema<'CoverSong'>[]
  picture: ReactNode
  isRound?: boolean
  isCurrent?: boolean
  children?: ReactNode
}

export function MediaTile({
  href,
  title,
  details,
  covers = [],
  picture,
  isRound = false,
  isCurrent = false,
  children,
}: MediaTileProps) {
  const tile = useId()
  const isOpened = useOpenedMedia()?.tile === tile

  return (
    <article className={styles.tile} data-current={isCurrent || undefined}>
      <OpenedCover isOpened={isOpened}>
        <div className={clsx(styles.picture, isRound && styles.round)}>{picture}</div>
      </OpenedCover>

      <h3 className={styles.title}>
        <Link href={href} onNavigate={() => openMedia({ tile, address: href, title, covers })}>
          <MediaTitle title={title} />
        </Link>
      </h3>

      <p className={styles.details}>{details}</p>

      {children && <div className={styles.play}>{children}</div>}
    </article>
  )
}
