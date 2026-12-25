'use client'

import type { MenuEntry } from '@/components/menu-entry'
import { usePlayer } from '@/lib/player/player'
import type { Song } from '@/lib/player/song'

import styles from './song-list.module.css'
import { SongRow } from './song-row'

type SongListProps = {
  songs: readonly Song[]
  findDetails?: (song: Song, place: number) => string
  findMoreEntries?: (song: Song, place: number) => MenuEntry[]
}

export function SongList({ songs, findDetails, findMoreEntries }: SongListProps) {
  const play = usePlayer((player) => player.play)

  const countEarlier = (id: string, place: number) =>
    songs.slice(0, place).filter((song) => song.id === id).length

  return (
    <ul className={styles.songs}>
      {songs.map((song, place) => (
        <li key={`${song.id} ${countEarlier(song.id, place)}`} className={styles.song}>
          <SongRow
            song={song}
            details={findDetails?.(song, place)}
            moreEntries={findMoreEntries?.(song, place)}
            onPlay={() => play(songs, place)}
          />
        </li>
      ))}
    </ul>
  )
}
