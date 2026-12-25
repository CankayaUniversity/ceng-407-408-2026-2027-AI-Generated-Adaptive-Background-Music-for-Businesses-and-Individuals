import { useState } from 'react'

import styles from './progress-bar.module.css'

type ProgressBarProps = {
  label: string
  secondsLeft: number | null
}

const smallestPart = 0.02
const largestPart = 0.96

export function ProgressBar({ label, secondsLeft }: ProgressBarProps) {
  const [allSeconds, setAllSeconds] = useState(secondsLeft)

  if (secondsLeft === null) {
    return (
      <div className={styles.track} role="progressbar" aria-label={label}>
        <div className={styles.unknown} />
      </div>
    )
  }

  if (allSeconds === null || secondsLeft > allSeconds) {
    setAllSeconds(secondsLeft)
  }

  const done = allSeconds ? 1 - secondsLeft / allSeconds : largestPart
  const part = Math.min(Math.max(done, smallestPart), largestPart)

  return (
    <div
      className={styles.track}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(part * 100)}
    >
      <div className={styles.bar} style={{ transform: `scaleX(${part})` }} />
    </div>
  )
}
