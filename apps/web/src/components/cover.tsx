import { clsx } from 'clsx'
import { useId } from 'react'

import type { Mood } from '@/lib/mood'

import { chooseCoverColor, coverTones } from './cover-color'
import styles from './cover.module.css'
import { drawWaves } from './cover-waves'

type CoverProps = {
  mood: Mood
  look?: 'tile' | 'whole'
}

export function Cover({ mood, look = 'whole' }: CoverProps) {
  const skyId = useId()
  const waves = drawWaves(mood)
  const tones = coverTones[chooseCoverColor(mood)]

  return (
    <svg
      className={clsx(styles.cover, styles[look])}
      style={{
        '--tone-light': tones.light,
        '--tone-soft': tones.soft,
        '--tone-strong': tones.strong,
        '--tone-deep': tones.deep,
      }}
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <linearGradient id={skyId} x2="1" y2="1">
        <stop className={styles.skyStart} />

        <stop className={styles.skyEnd} offset="1" />
      </linearGradient>

      <rect width="100" height="100" fill={`url(#${skyId})`} />

      <path className={styles.backWave} d={waves.back} />

      <path className={styles.middleWave} d={waves.middle} />

      <path className={styles.frontWave} d={waves.front} />
    </svg>
  )
}
