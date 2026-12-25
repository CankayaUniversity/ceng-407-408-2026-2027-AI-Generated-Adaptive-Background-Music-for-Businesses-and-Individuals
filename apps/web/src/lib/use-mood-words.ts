import { useTranslations } from 'next-intl'

import { findMoodLevel, moodAxes, type Mood, type MoodAxis, type MoodLevel } from './mood'

export type MoodWord = {
  axis: MoodAxis
  level: MoodLevel
  label: string
  word: string
}

export function useMoodWords(mood: Mood): MoodWord[] {
  const text = useTranslations('moodAxes')

  return moodAxes.map((axis) => {
    const level = findMoodLevel(mood[axis])

    return { axis, level, label: text(`${axis}.label`), word: text(`${axis}.${level}`) }
  })
}
