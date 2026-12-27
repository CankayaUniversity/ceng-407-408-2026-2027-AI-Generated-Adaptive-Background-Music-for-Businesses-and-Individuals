import { MusicalNoteIcon } from '@heroicons/react/24/outline'

import { Cover } from './cover'
import type { CoverSong } from './cover-art/draw-cover'
import styles from './playlist-cover.module.css'

const songsOfMosaic = 4

export function chooseCoverSongs(songs: readonly CoverSong[]): readonly CoverSong[] {
  return songs.slice(0, songs.length < songsOfMosaic ? 1 : songsOfMosaic)
}

type PlaylistCoverProps = {
  songs: readonly CoverSong[]
  isLive?: boolean
}

export function PlaylistCover({ songs, isLive }: PlaylistCoverProps) {
  const shown = chooseCoverSongs(songs)

  if (shown.length === 0) {
    return (
      <div className={styles.empty} aria-hidden="true">
        <MusicalNoteIcon />
      </div>
    )
  }

  return (
    <div className={styles.cover}>
      {shown.map((song) => (
        <Cover key={song.id} song={song} look="tile" isLive={isLive} />
      ))}
    </div>
  )
}
