import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { Cover } from '@/components/cover'
import type { MenuEntry } from '@/components/menu-entry'
import { PlaySymbol } from '@/components/play-symbol'
import { SongMenu } from '@/components/song-menu/song-menu'
import { usePlaySong } from '@/components/use-play-song'
import type { Song } from '@/lib/player/song'
import { writeTime } from '@/lib/time'

import { LikeButton } from './like-button'
import styles from './song-row.module.css'
import { SongText } from './song-text'

type SongRowProps = {
  song: Song
  info?: ReactNode
  details?: string
  moreEntries?: MenuEntry[]
  onPlay: () => void
}

export function SongRow({ song, info, details, moreEntries, onPlay }: SongRowProps) {
  const text = useTranslations()
  const { isCurrent, isPlaying, playOrPause } = usePlaySong(song, onPlay)

  return (
    <div className={styles.row} aria-current={isCurrent ? 'true' : undefined}>
      <button
        type="button"
        className={styles.play}
        aria-label={`${text(isPlaying ? 'player.pause' : 'player.play')}: ${song.title}`}
        onClick={playOrPause}
      >
        <Cover song={song} look="tile" isLive={isPlaying} />

        <span className={styles.symbol}>
          <PlaySymbol isPlaying={isPlaying} />
        </span>
      </button>

      <span className={styles.text}>
        <SongText song={song} details={details} isCurrent={isCurrent} />
      </span>

      {info ?? <span className={styles.genre}>{text(`genres.${song.genre}`)}</span>}

      <span className={styles.actions}>
        <LikeButton song={song} />

        <span className={styles.time}>{writeTime(song.length_ms / 1000)}</span>

        <SongMenu song={song} moreEntries={moreEntries} />
      </span>
    </div>
  )
}
