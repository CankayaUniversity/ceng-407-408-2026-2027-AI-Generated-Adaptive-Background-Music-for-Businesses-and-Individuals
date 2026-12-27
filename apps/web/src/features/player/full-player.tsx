import { Drawer } from '@base-ui/react/drawer'
import { ChevronDownIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { SoftChange } from '@/components/soft-change'
import { LikeButton } from '@/components/song-list/like-button'
import { SongText } from '@/components/song-list/song-text'
import type { Song } from '@/lib/player/song'

import { CurrentCover } from './current-cover'
import styles from './full-player.module.css'
import { KeysHelp } from './keys-help'
import { PlayerMessage } from './player-message'
import type { ViewTab } from './player-view'
import { QueueList } from './queue-list'
import { SeekBar } from './seek-bar'
import { SleepMenu } from './sleep-menu'
import { TransportControls } from './transport-controls'
import { ViewChoice } from './view-choice'
import { VolumeControl } from './volume-control'

type FullPlayerProps = {
  song: Song
  tab: ViewTab
  onSelect: (tab: ViewTab) => void
  onClose: () => void
}

export function FullPlayer({ song, tab, onSelect, onClose }: FullPlayerProps) {
  const text = useTranslations('player')

  return (
    <Drawer.Portal>
      <Drawer.Viewport className={styles.viewport}>
        <Drawer.Popup
          className={styles.popup}
          aria-label={text('full')}
          onClick={({ target }) => {
            if (target instanceof Element && target.closest('a')) {
              onClose()
            }
          }}
        >
          <div className={styles.header}>
            <IconButton
              label={text('close')}
              look="player"
              Icon={ChevronDownIcon}
              onClick={onClose}
            />

            <div className={styles.choice}>
              <ViewChoice tab={tab} onSelect={onSelect} />
            </div>

            <KeysHelp />
          </div>

          <div className={styles.content} data-tab={tab}>
            <div className={styles.song} data-view="now">
              <div className={styles.cover}>
                <SoftChange name={song.id}>
                  <CurrentCover song={song} />
                </SoftChange>
              </div>

              <div className={styles.name}>
                <SongText song={song} />

                <LikeButton song={song} />
              </div>

              <SeekBar />

              <TransportControls />

              <PlayerMessage />

              <div className={styles.extras}>
                <VolumeControl />

                <SleepMenu />
              </div>
            </div>

            <div className={styles.queue} data-view="queue">
              <QueueList current={song} />
            </div>
          </div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  )
}
