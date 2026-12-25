'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Cover } from '@/components/cover'
import { Tags } from '@/components/tags'
import { writePersonAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'
import { useIsLiked } from '@/lib/player/likes'
import { useMoodWords } from '@/lib/use-mood-words'

import { SongActions } from './song-actions'
import styles from './song-card.module.css'

export function SongCard({ song }: { song: Schema<'SongDetails'> }) {
  const text = useTranslations('song')
  const moodWords = useMoodWords(song)
  const likeCount = song.like_count - Number(song.is_liked) + Number(useIsLiked(song))

  return (
    <section className={styles.card}>
      <div className={styles.content}>
        <div className={styles.cover}>
          <Cover mood={song} />
        </div>

        <div className={styles.texts}>
          <Link className={styles.maker} href={writePersonAddress(song.maker.username)}>
            {song.maker.name}
          </Link>

          <p className={styles.numbers}>
            <span>{text('plays', { count: song.play_count })}</span>

            {' · '}

            <span>{text('likes', { count: likeCount })}</span>
          </p>

          <Tags tags={moodWords.map(({ word }) => word)} />
        </div>

        <SongActions song={song} />
      </div>
    </section>
  )
}
