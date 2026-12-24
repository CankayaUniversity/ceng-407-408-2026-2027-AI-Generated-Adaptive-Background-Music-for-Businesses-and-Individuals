import { useTranslations } from 'next-intl'

import { findMoodLevel, moodAxes, type Mood } from '@/lib/mood'

import styles from './mood-bars.module.css'

export function MoodBars({ mood }: { mood: Mood }) {
  const text = useTranslations('moodAxes')

  return (
    <dl className={styles.bars}>
      {moodAxes.map((axis) => (
        <div key={axis} className={styles.row}>
          <dt>{text(`${axis}.label`)}</dt>

          <dd>{text(`${axis}.${findMoodLevel(mood[axis])}`)}</dd>

          <span className={styles.track} aria-hidden="true">
            <span style={{ width: `${(mood[axis] + 1) * 50}%` }} />
          </span>
        </div>
      ))}
    </dl>
  )
}
