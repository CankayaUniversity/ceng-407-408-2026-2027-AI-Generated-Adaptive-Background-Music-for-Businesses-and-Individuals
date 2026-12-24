'use client'

import { AdjustmentsHorizontalIcon, ArrowPathIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { ChoiceGroup } from '@/components/choice-group'
import { MoodSlider } from '@/components/mood-slider'
import { TextArea } from '@/components/text-area'
import { findMoodLevel, moodAxes } from '@/lib/mood'

import styles from './song-wishes.module.css'
import { startingPoints } from './starting-points'
import { WishStep } from './wish-step'

const lengths = ['1', '2', '3']
const neutral = { valence: 0, energy: 0, texture: 0 }

export function SongWishes() {
  const text = useTranslations('create')
  const moodText = useTranslations('moodAxes')

  const [mood, setMood] = useState(neutral)
  const [vibe, setVibe] = useState('')
  const [length, setLength] = useState('2')
  const isNeutral = moodAxes.every((axis) => mood[axis] === 0)
  const words = moodAxes.map((axis) => moodText(`${axis}.${findMoodLevel(mood[axis])}`))

  return (
    <Card title={text('options')} icon={<AdjustmentsHorizontalIcon />}>
      <WishStep number={1} title={text('steps.start')}>
        <div className={styles.startingPoints}>
          {startingPoints.map(({ name, Icon, mood: point }) => {
            const isChosen = moodAxes.every((axis) => mood[axis] === point[axis])

            return (
              <Button
                key={name}
                look={isChosen ? 'primary' : undefined}
                aria-pressed={isChosen}
                onClick={() => setMood(point)}
              >
                <Icon aria-hidden="true" />

                {text(`startingPoints.${name}`)}
              </Button>
            )
          })}
        </div>
      </WishStep>

      <WishStep number={2} title={text('steps.tune')}>
        <div className={styles.sliders}>
          {moodAxes.map((axis) => (
            <MoodSlider
              key={axis}
              axis={axis}
              value={mood[axis]}
              onChange={(value) => setMood({ ...mood, [axis]: value })}
            />
          ))}
        </div>

        <div className={styles.reset}>
          <Button look="quiet" disabled={isNeutral} onClick={() => setMood(neutral)}>
            <ArrowPathIcon />

            {text('reset')}
          </Button>
        </div>

        <TextArea
          label={text('vibe')}
          note={text('optional')}
          example={text('vibeExample')}
          longest={200}
          value={vibe}
          onChange={setVibe}
        />
      </WishStep>

      <WishStep number={3} title={text('steps.length')}>
        <ChoiceGroup
          label={text('length')}
          look="segments"
          choices={lengths.map((value) => ({ value, label: text('minutes', { count: value }) }))}
          value={length}
          onChange={setLength}
        />
      </WishStep>

      <p className={styles.summary}>{[...words, text('minutes', { count: length })].join(' · ')}</p>

      <Button look="primary" isWide disabled>
        <SparklesIcon />

        {text('plan')}
      </Button>

      <p className={styles.soon}>{text('soon')}</p>
    </Card>
  )
}
