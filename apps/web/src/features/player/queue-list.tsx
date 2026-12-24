import { XMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from './icon-button'
import { usePlayer } from './player-provider'
import { findUpcoming } from './playlist'
import styles from './queue-list.module.css'
import { SongRow } from './song-row'

export function QueueList() {
  const text = useTranslations('player')
  const { playlist, change, play } = usePlayer()
  const upcoming = findUpcoming(playlist)

  return (
    <div className={styles.queue}>
      {playlist.queued.length > 0 && (
        <section>
          <h3>{text('queued')}</h3>

          <ul>
            {playlist.queued.map((item) => (
              <SongRow
                key={item.key}
                song={item.song}
                onPlay={() => change({ type: 'playQueued', item })}
              >
                <IconButton
                  label={text('remove')}
                  Icon={XMarkIcon}
                  onClick={() => change({ type: 'remove', key: item.key })}
                />
              </SongRow>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3>{text('nextUp')}</h3>

        {upcoming.length === 0 && <p>{text('listEnds')}</p>}

        <ul>
          {upcoming.map((song) => (
            <SongRow key={song} song={song} onPlay={() => play(song)} />
          ))}
        </ul>
      </section>
    </div>
  )
}
