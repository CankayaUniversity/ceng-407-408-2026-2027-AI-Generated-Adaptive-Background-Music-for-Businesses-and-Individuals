import { clsx } from 'clsx'
import { useId } from 'react'

import type { Mood } from '@/lib/mood'

import { chooseCoverColor } from './cover-color'
import styles from './cover.module.css'

type CoverProps = {
  mood: Mood
}

export function Cover({ mood }: CoverProps) {
  const skyId = useId()
  const swell = 14 + Math.round((mood.energy + 1) * 8)

  const backWave = `M0 ${62 - swell / 2} C25 ${62 - swell} 45 ${62 + swell / 2} 70 ${58 - swell / 2} S100 54 100 52 V100 H0Z`
  const middleWave = `M0 ${76 - swell / 3} C30 ${70 - swell / 2} 50 84 75 ${72 - swell / 3} S100 70 100 68 V100 H0Z`
  const frontWave = 'M0 90 C30 84 60 96 100 86 V100 H0Z'

  return (
    <svg
      className={clsx(styles.cover, styles[chooseCoverColor(mood)])}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <linearGradient id={skyId} x2="1" y2="1">
        <stop className={styles.skyStart} />

        <stop className={styles.skyEnd} offset="1" />
      </linearGradient>

      <rect width="100" height="100" fill={`url(#${skyId})`} />

      <path className={styles.backWave} d={backWave} />

      <path className={styles.middleWave} d={middleWave} />

      <path className={styles.frontWave} d={frontWave} />
    </svg>
  )
}
