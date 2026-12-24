import { useTranslations } from 'next-intl'

import { usePlayer } from './player-provider'
import styles from './seek-bar.module.css'

function writeTime(seconds: number) {
  const whole = Math.floor(seconds)

  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

export function SeekBar() {
  const text = useTranslations('player')
  const { position, duration, seek } = usePlayer()

  return (
    <div className={styles.bar}>
      <span>{writeTime(position)}</span>

      <input
        type="range"
        min={0}
        max={duration || 1}
        step={0.1}
        value={position}
        aria-label={text('seek')}
        aria-valuetext={writeTime(position)}
        onChange={(event) => seek(Number(event.target.value))}
      />

      <span>{writeTime(duration)}</span>
    </div>
  )
}
