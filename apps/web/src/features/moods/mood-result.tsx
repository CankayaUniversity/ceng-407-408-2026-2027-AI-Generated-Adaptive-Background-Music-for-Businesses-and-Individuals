import { ArrowUturnLeftIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { MoodSlider } from '@/components/mood-slider'
import { moodAxes, type Mood } from '@/lib/mood'

import type { RoomMood } from './read-answer'
import styles from './mood-result.module.css'

type MoodResultProps = {
  mood: RoomMood
  onChoose: () => void
}

export function MoodResult({ mood, onChoose }: MoodResultProps) {
  const text = useTranslations('mood.result')
  const [chosen, setChosen] = useState<Mood>(mood)
  const isChanged = moodAxes.some((axis) => chosen[axis] !== mood[axis])

  return (
    <Card title={text('title')} icon={<SparklesIcon />} description={mood.summary}>
      <ul className={styles.tags}>
        {mood.tags.map((tag, place) => (
          <li key={place} className={styles.tag}>
            {tag}
          </li>
        ))}
      </ul>

      {moodAxes.map((axis) => (
        <MoodSlider
          key={axis}
          axis={axis}
          value={chosen[axis]}
          onChange={(value) => {
            setChosen({ ...chosen, [axis]: value })
            onChoose()
          }}
        />
      ))}

      <Button look="quiet" disabled={!isChanged} onClick={() => setChosen(mood)}>
        <ArrowUturnLeftIcon />

        {text('reset')}
      </Button>

      <p className={styles.note}>{text('removed')}</p>
    </Card>
  )
}
