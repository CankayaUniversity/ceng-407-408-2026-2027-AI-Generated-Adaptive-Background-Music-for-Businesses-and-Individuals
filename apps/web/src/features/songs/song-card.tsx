'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Cover } from '@/components/cover'
import { PageHero } from '@/components/media/page-hero'
import { PlayCircle } from '@/components/media/play-circle'
import { Tags } from '@/components/tags'
import { usePlaySong } from '@/components/use-play-song'
import { writePersonAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'
import { useIsLiked } from '@/lib/player/likes'
import { usePlayer } from '@/lib/player/player'
import { writeTime } from '@/lib/time'
import { useMoodWords } from '@/lib/use-mood-words'

import { SongActions } from './song-actions'
import styles from './song-card.module.css'

type SongCardProps = {
  song: Schema<'SongDetails'>
}

export function SongCard({ song }: SongCardProps) {
  const text = useTranslations()
  const play = usePlayer((player) => player.play)
  const { isPlaying, playOrPause } = usePlaySong(song, () => play([song]))
  const moodWords = useMoodWords(song)
  const likeCount = song.like_count - Number(song.is_liked) + Number(useIsLiked(song))

  return (
    <PageHero
      showBack
      kind={text('kinds.song')}
      title={song.title}
      washOf={song}
      picture={<Cover song={song} isLive={isPlaying} />}
      details={
        <>
          <p className={styles.numbers}>
            <Link className={styles.maker} href={writePersonAddress(song.maker.username)}>
              {song.maker.name}
            </Link>

            {' · '}

            {writeTime(song.length_ms / 1000)}

            {' · '}

            {text('song.plays', { count: song.play_count })}

            {' · '}

            {text('song.likes', { count: likeCount })}
          </p>

          <Tags tags={[text('song.madeWithAi'), ...moodWords.map(({ word }) => word)]} />
        </>
      }
    >
      <PlayCircle
        label={text(isPlaying ? 'player.pause' : 'player.play')}
        size="large"
        isPlaying={isPlaying}
        onClick={playOrPause}
      />

      <SongActions song={song} />
    </PageHero>
  )
}
