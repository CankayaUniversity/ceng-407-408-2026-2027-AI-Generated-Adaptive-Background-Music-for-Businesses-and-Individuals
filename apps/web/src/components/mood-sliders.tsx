import { moodAxes, type Mood } from '@/lib/mood'

import { MoodSlider } from './mood-slider'
import styles from './mood-sliders.module.css'

type MoodSlidersProps = {
  mood: Mood
  onChange: (mood: Mood) => void
}

export function MoodSliders({ mood, onChange }: MoodSlidersProps) {
  return (
    <div className={styles.sliders}>
      {moodAxes.map((axis) => (
        <MoodSlider
          key={axis}
          axis={axis}
          value={mood[axis]}
          onChange={(value) => onChange({ ...mood, [axis]: value })}
        />
      ))}
    </div>
  )
}
