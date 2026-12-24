import { clsx } from 'clsx'
import { useId } from 'react'

import type { Mood } from '@/lib/mood'

import { chooseCoverColor } from './cover-color'
import styles from './cover.module.css'

type CoverProps = {
  mood: Mood
}

function drawWave(level: number, height: number): string {
  return `M0 ${level}q25 ${-height} 50 0t50 0t50 0t50 0V110H0Z`
}

export function Cover({ mood }: CoverProps) {
  const skyId = useId()
  const swell = 14 + Math.round((mood.energy + 1) * 8)

  const backWave = drawWave(58, swell)
  const middleWave = drawWave(74, swell * 0.7)
  const frontWave = drawWave(89, 9)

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
