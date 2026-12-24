import { HeartIcon, QueueListIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon, PlayIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { IconButton } from './icon-button'
import { usePlayer } from './player-provider'
import styles from './song-list.module.css'
import { SongRow } from './song-row'
import type { SongName } from './songs'

export function SongList({ songs }: { songs: readonly SongName[] }) {
  const text = useTranslations('player')
  const { play, change, playlist } = usePlayer()

  return (
    <ul className={styles.songs}>
      {songs.map((song) => {
        const isLiked = playlist.liked.includes(song)
        const title = text(`songs.${song}`)

        return (
          <SongRow key={song} song={song} onPlay={() => play(song)}>
            <IconButton
              label={`${text('addToQueue')}: ${title}`}
              Icon={QueueListIcon}
              onClick={() => change({ type: 'enqueue', song })}
            />

            <IconButton
              label={`${text(isLiked ? 'unlike' : 'like')}: ${title}`}
              Icon={isLiked ? HeartSolidIcon : HeartIcon}
              className={isLiked ? styles.liked : undefined}
              onClick={() => change({ type: 'like', song })}
            />

            <IconButton
              label={`${text('play')}: ${title}`}
              Icon={PlayIcon}
              onClick={() => play(song)}
            />
          </SongRow>
        )
      })}
    </ul>
  )
}
