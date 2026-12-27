import { ArrowPathRoundedSquareIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { ShuffleIcon } from '@/components/shuffle-icon'
import { usePlayer } from '@/lib/player/player'
import type { Repeat } from '@/lib/player/player-state'

import { PlayButton } from './play-button'
import { SkipButton } from './skip-button'
import styles from './transport-controls.module.css'

const nextRepeat: Record<Repeat, Repeat> = { off: 'all', all: 'one', one: 'off' }

export function TransportControls() {
  const text = useTranslations('player')
  const isShuffled = usePlayer((player) => player.isShuffled)
  const repeat = usePlayer((player) => player.repeat)
  const setShuffle = usePlayer((player) => player.setShuffle)
  const setRepeat = usePlayer((player) => player.setRepeat)

  return (
    <div className={styles.controls}>
      <IconButton
        label={text('shuffle')}
        look="player"
        Icon={ShuffleIcon}
        isPressed={isShuffled}
        onClick={() => setShuffle(!isShuffled)}
      />

      <SkipButton direction="previous" />

      <PlayButton />

      <SkipButton direction="next" />

      <span className={styles.repeat}>
        <IconButton
          label={text(`repeat.${repeat}`)}
          look="player"
          Icon={ArrowPathRoundedSquareIcon}
          isPressed={repeat !== 'off'}
          onClick={() => setRepeat(nextRepeat[repeat])}
        />

        {repeat === 'one' && <span aria-hidden="true">1</span>}
      </span>
    </div>
  )
}
