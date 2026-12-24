import { SparklesIcon } from '@heroicons/react/24/solid'
import { clsx } from 'clsx'
import { useId } from 'react'

import { MusicPattern } from './music-pattern'

import styles from './night-backdrop.module.css'

export function NightBackdrop({ still = false }: { still?: boolean }) {
  const id = useId()

  return (
    <div className={clsx(styles.backdrop, still && styles.still)} aria-hidden="true">
      <svg className={styles.waves} viewBox="0 0 1200 1000" preserveAspectRatio="none">
        <linearGradient id={`${id}corner`} x2="1" y2="1">
          <stop className={styles.green} />

          <stop className={styles.clear} offset="1" />
        </linearGradient>

        <linearGradient id={`${id}floor`} x2="1">
          <stop className={styles.violet} />

          <stop className={styles.mint} offset="0.45" />

          <stop className={styles.purple} offset="1" />
        </linearGradient>

        <path fill={`url(#${id}corner)`} d="M0 0H330C220 20 190 70 130 115S50 150 0 150Z" />

        <path
          className={styles.back}
          fill={`url(#${id}floor)`}
          d="M0 880q150 -130 300 0t300 0t300 0t300 0t300 0t300 0V1040H0Z"
        />

        <path
          className={styles.front}
          fill={`url(#${id}floor)`}
          d="M0 935q150 -110 300 0t300 0t300 0t300 0t300 0t300 0V1040H0Z"
        />
      </svg>

      <MusicPattern />

      <SparklesIcon className={styles.firstSpark} />

      <SparklesIcon className={styles.secondSpark} />
    </div>
  )
}
