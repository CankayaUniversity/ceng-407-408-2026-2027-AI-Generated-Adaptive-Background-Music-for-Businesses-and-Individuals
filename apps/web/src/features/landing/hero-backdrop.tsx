import { SparklesIcon } from '@heroicons/react/24/solid'
import { useId } from 'react'

import { MusicPattern } from '@/components/music-pattern'

import styles from './hero-backdrop.module.css'

export function HeroBackdrop() {
  const id = useId()

  return (
    <div className={styles.backdrop} aria-hidden="true">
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
          d="M0 850C110 790 210 850 320 900S560 990 760 930S1040 800 1200 820V1000H0Z"
        />

        <path
          fill={`url(#${id}floor)`}
          d="M0 920C90 860 200 850 330 930S580 1010 800 975S1060 860 1200 850V1000H0Z"
        />
      </svg>

      <MusicPattern />

      <SparklesIcon className={styles.firstSpark} />

      <SparklesIcon className={styles.secondSpark} />
    </div>
  )
}
