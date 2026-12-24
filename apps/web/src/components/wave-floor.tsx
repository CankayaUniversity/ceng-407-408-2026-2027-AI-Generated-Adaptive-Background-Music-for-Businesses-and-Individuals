import { useId } from 'react'

import styles from './wave-floor.module.css'

export function WaveFloor() {
  const id = useId()

  return (
    <svg className={styles.floor} viewBox="0 0 1200 200" preserveAspectRatio="none">
      <linearGradient id={id} x2="1">
        <stop className={styles.blue} />

        <stop className={styles.teal} offset="0.5" />

        <stop className={styles.blue} offset="1" />
      </linearGradient>

      <path
        className={styles.back}
        fill={`url(#${id})`}
        d="M0 80q150 -70 300 0t300 0t300 0t300 0t300 0t300 0V200H0Z"
      />

      <path
        className={styles.front}
        fill={`url(#${id})`}
        d="M0 135q150 -60 300 0t300 0t300 0t300 0t300 0t300 0V200H0Z"
      />
    </svg>
  )
}
