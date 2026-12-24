import { PlayIcon, PlusIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { IconButton } from './icon-button'
import { usePlayer } from './player-provider'
import styles from './home-song-list.module.css'
import { SongRow } from './song-row'
import type { SongName } from './songs'

export function HomeSongList({ songs }: { songs: readonly SongName[] }) {
  const text = useTranslations('player')
  const { play, change } = usePlayer()

  return (
    <ul className={styles.songs}>
      {songs.map((song) => (
        <SongRow key={song} song={song} onPlay={() => play(song)}>
          <IconButton
            label={`${text('addToQueue')}: ${text(`songs.${song}`)}`}
            Icon={PlusIcon}
            onClick={() => change({ type: 'enqueue', song })}
          />

          <IconButton
            label={`${text('play')}: ${text(`songs.${song}`)}`}
            Icon={PlayIcon}
            onClick={() => play(song)}
          />
        </SongRow>
      ))}
    </ul>
  )
}
