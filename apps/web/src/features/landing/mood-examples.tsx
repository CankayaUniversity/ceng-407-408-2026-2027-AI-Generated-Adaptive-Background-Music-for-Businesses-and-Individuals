import { HeartIcon, MusicalNoteIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { Fragment } from 'react'

import { Cover } from '@/components/cover'

import styles from './mood-examples.module.css'
import { sampleCovers } from './sample-covers'

const moods = [
  { mood: 'calm', label: 'moodAxes.energy.veryLow' },
  { mood: 'friendly', label: 'landing.examples.warm' },
  { mood: 'electric', label: 'moodAxes.energy.high' },
] as const

export function MoodExamples() {
  const text = useTranslations()

  return (
    <div className={styles.examples} role="radiogroup" aria-labelledby="example-title">
      <p id="example-title">{text('landing.examples.title')}</p>

      {moods.map(({ mood, label }) => (
        <Fragment key={mood}>
          <label className={styles.choice}>
            <input
              type="radio"
              name="mood"
              value={mood}
              defaultChecked={mood === 'friendly'}
              aria-describedby={`example-${mood}`}
            />

            <span className={styles.picture}>
              <Cover song={sampleCovers[mood]} />

              <span className={styles.burst} aria-hidden="true">
                <MusicalNoteIcon />

                <SparklesIcon />

                <HeartIcon />
              </span>
            </span>

            {text(label)}
          </label>

          <p id={`example-${mood}`} className={styles.description}>
            {text(`landing.examples.${mood}`)}
          </p>
        </Fragment>
      ))}
    </div>
  )
}
