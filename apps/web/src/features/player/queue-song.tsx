import { Cover } from '@/components/cover'
import { SongText } from '@/components/song-list/song-text'
import type { Song } from '@/lib/player/song'

import { CurrentCover } from './current-cover'
import styles from './queue-song.module.css'

type QueueSongProps = {
  song: Song
  isCurrent?: boolean
}

export function QueueSong({ song, isCurrent = false }: QueueSongProps) {
  return (
    <span className={styles.song}>
      <span className={styles.cover}>
        {isCurrent ? <CurrentCover song={song} /> : <Cover song={song} />}
      </span>

      <SongText song={song} />
    </span>
  )
}
