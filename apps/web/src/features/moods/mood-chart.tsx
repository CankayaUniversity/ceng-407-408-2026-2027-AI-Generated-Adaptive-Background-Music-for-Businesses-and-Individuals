import { useTranslations } from 'next-intl'

import { findMoodLevel, type MoodAxis } from '@/lib/mood'

import styles from './mood-chart.module.css'
import { moodHistory } from './sample-moods'

const levels = ['veryHigh', 'high', 'middle', 'low', 'veryLow'] as const

export function MoodChart({ axis }: { axis: MoodAxis }) {
  const text = useTranslations('moodAxes')

  const points = moodHistory.map(({ time, mood }, step) => ({
    time,
    value: mood[axis],
    x: (step / (moodHistory.length - 1)) * 100,
    y: (1 - mood[axis]) * 50,
  }))

  const line = points.map(({ x, y }) => `${x},${y}`).join(' ')

  return (
    <figure className={styles.chart}>
      <ul className={styles.levels} aria-hidden="true">
        {levels.map((level) => (
          <li key={level}>{text(`${axis}.${level}`)}</li>
        ))}
      </ul>

      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className={styles.grid} d="M0 0H100M0 25H100M0 50H100M0 75H100M0 100H100" />

        <polygon className={styles.area} points={`0,100 ${line} 100,100`} />

        <polyline className={styles.line} points={line} />
      </svg>

      <ol className={styles.times}>
        {points.map(({ time, value }) => (
          <li key={time}>
            {time}

            <span className={styles.hidden}>{text(`${axis}.${findMoodLevel(value)}`)}</span>
          </li>
        ))}
      </ol>
    </figure>
  )
}
