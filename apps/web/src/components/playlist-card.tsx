import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { writePlaylistAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

import styles from './playlist-card.module.css'
import { PlaylistCover } from './playlist-cover'

export function PlaylistCard({ playlist }: { playlist: Schema<'PlaylistCard'> }) {
  const text = useTranslations('shared')

  return (
    <Link className={styles.card} href={writePlaylistAddress(playlist.id)}>
      <PlaylistCover moods={playlist.covers} />

      <p className={styles.title}>{playlist.title}</p>

      <p className={styles.details}>
        {`${text('songCount', { count: playlist.song_count })} · ${playlist.maker.name}`}
      </p>
    </Link>
  )
}
