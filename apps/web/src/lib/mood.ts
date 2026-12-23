export type Mood = {
  valence: number
  energy: number
  texture: number
}

export type MoodAxis = keyof Mood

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
