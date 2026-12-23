'use client'

import { AdjustmentsHorizontalIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { ChoiceGroup } from '@/components/choice-group'
import { TextArea } from '@/components/text-area'
import { MoodSlider } from '@/features/moods/mood-slider'
import type { MoodAxis } from '@/lib/mood'

import styles from './song-wishes.module.css'
import { startingPoints } from './starting-points'

const axes: MoodAxis[] = ['valence', 'energy', 'texture']
const lengths = ['1', '2', '3']

export function SongWishes() {
  const text = useTranslations('create')

  const [mood, setMood] = useState({ valence: 0, energy: 0, texture: 0 })
  const [vibe, setVibe] = useState('')
  const [length, setLength] = useState('2')

  return (
    <Card title={text('options')} icon={<AdjustmentsHorizontalIcon aria-hidden="true" />}>
      <div>
        <h3 className={styles.heading}>{text('startFrom')}</h3>

        <div className={styles.startingPoints}>
          {startingPoints.map((point) => (
            <Button key={point.name} onClick={() => setMood(point.mood)}>
              {text(`startingPoints.${point.name}`)}
            </Button>
          ))}
        </div>
      </div>

      <div className={styles.sliders}>
        {axes.map((axis) => (
          <MoodSlider
            key={axis}
            axis={axis}
            value={mood[axis]}
            onChange={(value) => setMood({ ...mood, [axis]: value })}
          />
        ))}
      </div>

      <TextArea
        label={text('vibe')}
        note={text('optional')}
        example={text('vibeExample')}
        longest={200}
        value={vibe}
        onChange={setVibe}
      />

      <ChoiceGroup
        label={text('length')}
        look="segments"
        choices={lengths.map((value) => ({ value, label: text('minutes', { count: value }) }))}
        value={length}
        onChange={setLength}
      />

      <Button look="wide primary" disabled>
        <SparklesIcon aria-hidden="true" />

        {text('plan')}
      </Button>
    </Card>
  )
}
