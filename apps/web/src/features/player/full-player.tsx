import { ChevronDownIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import styles from './full-player.module.css'
import { IconButton } from './icon-button'
import { PlaybackOptions } from './playback-options'
import type { ViewTab } from './player-view'
import { SeekBar } from './seek-bar'
import { TransportControls } from './transport-controls'
import { ViewContent } from './view-content'
import { VolumeControl } from './volume-control'

type FullPlayerProps = {
  tab: ViewTab
  onSelect: (tab: ViewTab) => void
  onClose: () => void
}

function openDialog(dialog: HTMLDialogElement | null) {
  if (dialog && !dialog.open) {
    dialog.showModal()
  }
}

export function FullPlayer({ tab, onSelect, onClose }: FullPlayerProps) {
  const text = useTranslations('player')

  return (
    <dialog ref={openDialog} className={styles.dialog} aria-label={text('full')} onClose={onClose}>
      <IconButton label={text('close')} Icon={ChevronDownIcon} onClick={onClose} />

      <div className={styles.content}>
        <ViewContent tab={tab} onSelect={onSelect} />
      </div>

      <div className={styles.controls}>
        <SeekBar />

        <TransportControls />

        <VolumeControl />

        <PlaybackOptions />
      </div>
    </dialog>
  )
}
