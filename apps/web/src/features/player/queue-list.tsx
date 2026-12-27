import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { SortableList } from '@/components/sortable/sortable-list'
import { usePlayer } from '@/lib/player/player'
import type { Song } from '@/lib/player/song'

import styles from './queue-list.module.css'
import { QueueRow } from './queue-row'
import { QueueSong } from './queue-song'

export function QueueList({ current }: { current: Song }) {
  const text = useTranslations('player')
  const upcoming = usePlayer(({ queue }) => queue.upcoming)
  const startsAgain = usePlayer(({ queue }) => queue.nextRound.length > 0)
  const moveInQueue = usePlayer((player) => player.moveInQueue)
  const clearQueue = usePlayer((player) => player.clearQueue)

  return (
    <div className={styles.queue}>
      <section>
        <div className={styles.heading}>
          <h3>{text('view.now')}</h3>
        </div>

        <QueueSong song={current} isCurrent />
      </section>

      <section>
        <div className={styles.heading}>
          <h3>{text('nextUp')}</h3>

          {upcoming.length > 0 && (
            <Button look="quiet" onClick={clearQueue}>
              {text('clear')}
            </Button>
          )}
        </div>

        {upcoming.length === 0 && (
          <p className={styles.end}>{text(startsAgain ? 'startsAgain' : 'listEnds')}</p>
        )}

        <SortableList onMove={(key, place) => moveInQueue(Number(key), place)}>
          {upcoming.map((entry, place) => (
            <QueueRow key={entry.key} entry={entry} place={place} />
          ))}
        </SortableList>
      </section>
    </div>
  )
}
