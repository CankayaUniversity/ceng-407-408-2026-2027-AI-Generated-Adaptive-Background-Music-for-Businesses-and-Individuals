import { usePlayer } from '@/lib/player/player'
import { isActive } from '@/lib/player/player-state'

import styles from './playing-bars.module.css'

export function PlayingBars() {
  const isPlaying = usePlayer(({ status }) => isActive(status))

  return (
    <span className={styles.bars} data-playing={isPlaying} aria-hidden="true">
      <span />

      <span />

      <span />
    </span>
  )
}
