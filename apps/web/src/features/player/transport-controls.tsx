import {
  ArrowPathRoundedSquareIcon,
  ArrowsRightLeftIcon,
  BackwardIcon,
  ForwardIcon,
  PauseIcon,
  PlayIcon,
} from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { IconButton } from './icon-button'
import { usePlayer } from './player-provider'
import styles from './transport-controls.module.css'

export function TransportControls() {
  const text = useTranslations('player')
  const player = usePlayer()
  const { isShuffle, repeat } = player.playlist

  return (
    <div className={styles.controls}>
      <IconButton
        label={text('shuffle')}
        Icon={ArrowsRightLeftIcon}
        isPressed={isShuffle}
        onClick={player.toggleShuffle}
      />

      <IconButton label={text('previous')} Icon={BackwardIcon} onClick={player.previous} />

      <IconButton
        label={text(player.isPlaying ? 'pause' : 'play')}
        Icon={player.isPlaying ? PauseIcon : PlayIcon}
        isMain
        onClick={player.toggle}
      />

      <IconButton label={text('next')} Icon={ForwardIcon} onClick={player.next} />

      <span className={styles.repeat}>
        <IconButton
          label={text(`repeat.${repeat}`)}
          Icon={ArrowPathRoundedSquareIcon}
          isPressed={repeat !== 'off'}
          onClick={() => player.change({ type: 'repeat' })}
        />

        {repeat === 'one' && <span aria-hidden="true">1</span>}
      </span>
    </div>
  )
}
