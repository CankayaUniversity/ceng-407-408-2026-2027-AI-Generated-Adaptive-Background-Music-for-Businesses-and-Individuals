import {
  ArrowsPointingOutIcon,
  ChatBubbleBottomCenterTextIcon,
  QueueListIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Cover } from '@/components/cover'

import { IconButton } from './icon-button'
import styles from './player-bar.module.css'
import { usePlayer } from './player-provider'
import type { PlayerView, ViewTab } from './player-view'
import { SeekBar } from './seek-bar'
import { songMoods } from './songs'
import { TransportControls } from './transport-controls'
import { VolumeControl } from './volume-control'

type PlayerBarProps = {
  view: PlayerView
  onView: (view: PlayerView) => void
}

export function PlayerBar({ view, onView }: PlayerBarProps) {
  const text = useTranslations('player')
  const { current } = usePlayer().playlist

  if (!current) {
    return null
  }

  const isOpen = (tab: ViewTab) => view.kind === 'panel' && view.tab === tab
  const toggle = (tab: ViewTab) => onView(isOpen(tab) ? { kind: 'bar' } : { kind: 'panel', tab })

  return (
    <section className={styles.bar} aria-label={text('name')} data-player-bar>
      <button
        type="button"
        className={styles.song}
        onClick={() => onView({ kind: 'full', tab: 'now' })}
      >
        <span className={styles.cover}>
          <Cover mood={songMoods[current]} />
        </span>

        {text(`songs.${current}`)}
      </button>

      <div className={styles.center}>
        <TransportControls />

        <SeekBar />
      </div>

      <div className={styles.side}>
        <IconButton
          label={text('view.lyrics')}
          Icon={ChatBubbleBottomCenterTextIcon}
          className={styles.panelButton}
          isPressed={isOpen('lyrics')}
          onClick={() => toggle('lyrics')}
        />

        <IconButton
          label={text('view.queue')}
          Icon={QueueListIcon}
          className={styles.panelButton}
          isPressed={isOpen('queue')}
          onClick={() => toggle('queue')}
        />

        <span className={styles.volume}>
          <VolumeControl />
        </span>

        <IconButton
          label={text('full')}
          Icon={ArrowsPointingOutIcon}
          onClick={() => onView({ kind: 'full', tab: 'now' })}
        />
      </div>
    </section>
  )
}
