import type { Schema } from '@/lib/api/schema-type'

import { PlaylistCard } from './playlist-card'
import styles from './playlist-card.module.css'

export function PlaylistCards({ playlists }: { playlists: Schema<'PlaylistCard'>[] }) {
  return (
    <ul className={styles.grid}>
      {playlists.map((playlist) => (
        <li key={playlist.id} className={styles.item}>
          <PlaylistCard playlist={playlist} />
        </li>
      ))}
    </ul>
  )
}
