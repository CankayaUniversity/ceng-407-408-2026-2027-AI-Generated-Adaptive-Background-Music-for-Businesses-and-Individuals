import { ArrowsPointingOutIcon, QueueListIcon, ViewColumnsIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { LikeButton } from '@/components/song-list/like-button'
import type { Song } from '@/lib/player/song'

import { NextButton } from './next-button'
import { PlayButton } from './play-button'
import styles from './player-bar.module.css'
import { PlayerMessage } from './player-message'
import type { PlayerView, ViewTab } from './player-view'
import { ProgressLine } from './progress-line'
import { SeekBar } from './seek-bar'
import { SleepMenu } from './sleep-menu'
import { SongSummary } from './song-summary'
import { TransportControls } from './transport-controls'
import { VolumeControl } from './volume-control'

type PlayerBarProps = {
  song: Song
  view: PlayerView
  onView: (view: PlayerView) => void
}

const panels = [
  { tab: 'now', Icon: ViewColumnsIcon },
  { tab: 'queue', Icon: QueueListIcon },
] as const

export function PlayerBar({ song, view, onView }: PlayerBarProps) {
  const text = useTranslations('player')
  const open = () => onView({ place: 'full', tab: 'now' })
  const isOpen = (tab: ViewTab) => view.place === 'panel' && view.tab === tab

  return (
    <section className={styles.bar} aria-label={text('name')} data-player-bar>
      <div className={styles.song}>
        <SongSummary song={song} onOpen={open} />

        <LikeButton song={song} />
      </div>

      <div className={styles.quick}>
        <PlayButton />

        <NextButton />
      </div>

      <div className={styles.center}>
        <TransportControls />

        <SeekBar />
      </div>

      <div className={styles.side}>
        {panels.map(({ tab, Icon }) => (
          <span key={tab} className={styles.panelButton}>
            <IconButton
              label={text(`view.${tab}`)}
              Icon={Icon}
              isPressed={isOpen(tab)}
              onClick={() => onView({ place: isOpen(tab) ? 'bar' : 'panel', tab })}
            />
          </span>
        ))}

        <SleepMenu />

        <span className={styles.volume}>
          <VolumeControl />
        </span>

        <IconButton label={text('full')} Icon={ArrowsPointingOutIcon} onClick={open} />
      </div>

      <div className={styles.message}>
        <PlayerMessage />
      </div>

      <ProgressLine className={styles.progress} />
    </section>
  )
}
