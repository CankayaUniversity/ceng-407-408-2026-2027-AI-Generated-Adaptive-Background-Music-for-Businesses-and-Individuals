export const moodAxes = ['valence', 'energy', 'texture'] as const

export type MoodAxis = (typeof moodAxes)[number]

export type Mood = Record<MoodAxis, number>

export type MoodLevel = 'veryLow' | 'low' | 'middle' | 'high' | 'veryHigh'

export function findMoodLevel(value: number): MoodLevel {
  if (value < -0.55) {
    return 'veryLow'
  }

  if (value < -0.25) {
    return 'low'
  }

  if (value <= 0.25) {
    return 'middle'
  }

  return value <= 0.55 ? 'high' : 'veryHigh'
}
