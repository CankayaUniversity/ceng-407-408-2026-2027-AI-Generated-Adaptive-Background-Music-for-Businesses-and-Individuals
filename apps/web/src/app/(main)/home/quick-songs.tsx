'use client'

import { useTranslations } from 'next-intl'

import { Cover } from '@/components/cover'
import { PlaySymbol } from '@/components/play-symbol'
import { usePlaySong } from '@/components/use-play-song'
import { usePlayer } from '@/lib/player/player'
import type { Song } from '@/lib/player/song'

import styles from './quick-songs.module.css'

function QuickSong({ song, onPlay }: { song: Song; onPlay: () => void }) {
  const text = useTranslations('player')
  const { isCurrent, isPlaying, playOrPause } = usePlaySong(song, onPlay)

  return (
    <button
      className={styles.quick}
      type="button"
      aria-current={isCurrent || undefined}
      aria-label={`${text(isPlaying ? 'pause' : 'play')}: ${song.title}`}
      onClick={playOrPause}
    >
      <Cover song={song} look="tile" isLive={isPlaying} />

      <span className={styles.name}>{song.title}</span>

      <PlaySymbol isPlaying={isPlaying} />
    </button>
  )
}

export function QuickSongs({ songs }: { songs: Song[] }) {
  const text = useTranslations('home')
  const play = usePlayer((state) => state.play)

  return (
    <section className={styles.grid} aria-label={text('recent')}>
      {songs.slice(0, 8).map((song, index) => (
        <QuickSong key={song.id} song={song} onPlay={() => play(songs, index)} />
      ))}
    </section>
  )
}
