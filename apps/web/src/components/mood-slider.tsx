import { clsx } from 'clsx'
import { useTranslations } from 'next-intl'
import { useId } from 'react'

import { findMoodLevel, type MoodAxis } from '@/lib/mood'

import levels from './mood-level.module.css'
import styles from './mood-slider.module.css'

type MoodSliderProps = {
  axis: MoodAxis
  value: number
  onChange: (value: number) => void
}

export function MoodSlider({ axis, value, onChange }: MoodSliderProps) {
  const id = useId()
  const text = useTranslations(`moodAxes.${axis}`)

  const level = findMoodLevel(value)
  const place = (value + 1) / 2

  return (
    <div className={styles.slider} style={{ '--place': place }}>
      <label htmlFor={id}>{text('label')}</label>

      <span className={clsx(styles.word, levels[level])} aria-hidden="true">
        {text(level)}
      </span>

      <input
        id={id}
        className={styles.input}
        type="range"
        min={-1}
        max={1}
        step={0.1}
        value={value}
        aria-valuetext={text(level)}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />

      <span className={styles.end} aria-hidden="true">
        {text('veryLow')}
      </span>

      <span className={styles.end} aria-hidden="true">
        {text('veryHigh')}
      </span>
    </div>
  )
}
