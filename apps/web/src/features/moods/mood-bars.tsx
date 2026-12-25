import levels from '@/components/mood-level.module.css'
import type { Mood } from '@/lib/mood'
import { useMoodWords } from '@/lib/use-mood-words'

import styles from './mood-bars.module.css'

export function MoodBars({ mood }: { mood: Mood }) {
  return (
    <dl className={styles.bars}>
      {useMoodWords(mood).map(({ axis, level, label, word }) => (
        <div key={axis} className={styles.row}>
          <dt>{label}</dt>

          <dd className={levels[level]}>{word}</dd>

          <span className={styles.track} aria-hidden="true">
            <span style={{ transform: `scaleX(${mood[axis]})` }} />
          </span>
        </div>
      ))}
    </dl>
  )
}
