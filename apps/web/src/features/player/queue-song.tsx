import { Cover } from '@/components/cover'
import { SongText } from '@/components/song-list/song-text'
import type { Song } from '@/lib/player/song'

import styles from './queue-song.module.css'

export function QueueSong({ song }: { song: Song }) {
  return (
    <span className={styles.song}>
      <span className={styles.cover}>
        <Cover mood={song} />
      </span>

      <SongText song={song} />
    </span>
  )
}
