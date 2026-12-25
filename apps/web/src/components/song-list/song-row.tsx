import { PauseIcon, PlayIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { Cover } from '@/components/cover'
import { IconButton } from '@/components/icon-button'
import type { MenuEntry } from '@/components/menu-entry'
import { SongMenu } from '@/components/song-menu/song-menu'
import { usePlaySong } from '@/components/use-play-song'
import type { Song } from '@/lib/player/song'
import { useSongDetails } from '@/lib/use-song-details'

import { LikeButton } from './like-button'
import styles from './song-row.module.css'
import { SongText } from './song-text'

type SongRowProps = {
  song: Song
  details?: string
  moreEntries?: MenuEntry[]
  onPlay: () => void
}

export function SongRow({ song, details, moreEntries, onPlay }: SongRowProps) {
  const text = useTranslations('player')
  const usualDetails = useSongDetails(song)
  const { isCurrent, isPlaying, playOrPause } = usePlaySong(song, onPlay)

  return (
    <div className={styles.row} aria-current={isCurrent ? 'true' : undefined}>
      <span className={styles.cover}>
        <Cover mood={song} />
      </span>

      <span className={styles.text}>
        <SongText song={song} details={details ?? usualDetails} isCurrent={isCurrent} />
      </span>

      <span className={styles.actions}>
        <SongMenu song={song} moreEntries={moreEntries} />

        <LikeButton song={song} />
      </span>

      <IconButton
        label={`${text(isPlaying ? 'pause' : 'play')}: ${song.title}`}
        Icon={isPlaying ? PauseIcon : PlayIcon}
        className={styles.play}
        onClick={playOrPause}
      />
    </div>
  )
}
