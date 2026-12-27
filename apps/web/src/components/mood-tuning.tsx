import { ArrowUturnLeftIcon } from '@heroicons/react/24/outline'

import type { Mood } from '@/lib/mood'

import { Button } from './button'
import { MoodSliders } from './mood-sliders'
import styles from './mood-tuning.module.css'

type MoodTuningProps = {
  mood: Mood
  resetLabel: string
  canReset: boolean
  onChange: (mood: Mood) => void
  onReset: () => void
}

export function MoodTuning({ mood, resetLabel, canReset, onChange, onReset }: MoodTuningProps) {
  return (
    <div>
      <MoodSliders mood={mood} onChange={onChange} />

      <div className={styles.reset}>
        <Button look="quiet" disabled={!canReset} onClick={onReset}>
          <ArrowUturnLeftIcon aria-hidden="true" />

          {resetLabel}
        </Button>
      </div>
    </div>
  )
}
