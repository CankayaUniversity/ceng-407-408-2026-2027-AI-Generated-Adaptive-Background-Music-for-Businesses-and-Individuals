import { useTranslations } from 'next-intl'

import { SoftChange } from '@/components/soft-change'
import { LikeButton } from '@/components/song-list/like-button'
import { SongText } from '@/components/song-list/song-text'
import { SongMenu } from '@/components/song-menu/song-menu'
import { usePlayer } from '@/lib/player/player'
import type { Song } from '@/lib/player/song'

import { CurrentCover } from './current-cover'
import styles from './now-playing.module.css'
import { QueueSong } from './queue-song'

export function NowPlaying({ song }: { song: Song }) {
  const text = useTranslations('player')
  const next = usePlayer(({ queue }) => queue.upcoming[0] ?? queue.nextRound[0])

  return (
    <div className={styles.now}>
      <SoftChange name={song.id}>
        <CurrentCover song={song} />
      </SoftChange>

      <div className={styles.song}>
        <SongText song={song} />

        <SongMenu song={song} />

        <LikeButton song={song} />
      </div>

      {next && (
        <section>
          <h3 className={styles.next}>{text('nextUp')}</h3>

          <QueueSong song={next.song} />
        </section>
      )}
    </div>
  )
}
