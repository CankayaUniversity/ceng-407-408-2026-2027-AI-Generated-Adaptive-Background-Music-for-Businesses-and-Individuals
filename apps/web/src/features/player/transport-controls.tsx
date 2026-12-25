import {
  ArrowPathRoundedSquareIcon,
  ArrowsRightLeftIcon,
  BackwardIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { usePlayer } from '@/lib/player/player'
import type { Repeat } from '@/lib/player/player-state'

import { NextButton } from './next-button'
import { PlayButton } from './play-button'
import styles from './transport-controls.module.css'

const nextRepeat: Record<Repeat, Repeat> = { off: 'all', all: 'one', one: 'off' }

export function TransportControls() {
  const text = useTranslations('player')
  const isShuffled = usePlayer((player) => player.isShuffled)
  const repeat = usePlayer((player) => player.repeat)
  const previous = usePlayer((player) => player.previous)
  const setShuffle = usePlayer((player) => player.setShuffle)
  const setRepeat = usePlayer((player) => player.setRepeat)

  return (
    <div className={styles.controls}>
      <IconButton
        label={text('shuffle')}
        Icon={ArrowsRightLeftIcon}
        isPressed={isShuffled}
        onClick={() => setShuffle(!isShuffled)}
      />

      <IconButton label={text('previous')} Icon={BackwardIcon} onClick={previous} />

      <PlayButton />

      <NextButton />

      <span className={styles.repeat}>
        <IconButton
          label={text(`repeat.${repeat}`)}
          Icon={ArrowPathRoundedSquareIcon}
          isPressed={repeat !== 'off'}
          onClick={() => setRepeat(nextRepeat[repeat])}
        />

        {repeat === 'one' && <span aria-hidden="true">1</span>}
      </span>
    </div>
  )
}
