import { useTranslations } from 'next-intl'

import hidden from '@/components/hidden.module.css'
import type { Schema } from '@/lib/api/schema-type'
import { findMoodLevel, type MoodAxis } from '@/lib/mood'
import { useTimeTexts } from '@/lib/use-time-texts'

import styles from './mood-chart.module.css'

const mostTimes = 5

const levels = ['veryHigh', 'high', 'middle', 'low', 'veryLow'] as const

type MoodChartProps = {
  moods: readonly Schema<'SavedMood'>[]
  axis: MoodAxis
}

export function MoodChart({ moods, axis }: MoodChartProps) {
  const text = useTranslations('moodAxes')
  const { writeTime } = useTimeTexts()

  const points = moods.map((mood, step) => ({
    id: mood.id,
    time: writeTime(mood.created_at),
    value: mood[axis],
    x: (step / (moods.length - 1)) * 100,
    y: (1 - mood[axis]) * 50,
  }))

  const pointsForATime = Math.ceil(points.length / mostTimes)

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
        {points.map(({ id, time, value }, step) => (
          <li key={id} className={step % pointsForATime === 0 ? undefined : styles.withoutTime}>
            {time}

            <span className={hidden.text}>{text(`${axis}.${findMoodLevel(value)}`)}</span>
          </li>
        ))}
      </ol>
    </figure>
  )
}
