export const moodAxes = ['valence', 'energy', 'texture'] as const

export type MoodAxis = (typeof moodAxes)[number]

export type Mood = Record<MoodAxis, number>

export type RoomMood = Mood & {
  place: string | null
  name: string
  summary: string
  tags: string[]
}

export const neutralMood: Mood = { valence: 0, energy: 0, texture: 0 }

export function pickMood({ valence, energy, texture }: Mood): Mood {
  return { valence, energy, texture }
}

export function listRoomTags({ place, tags }: Pick<RoomMood, 'place' | 'tags'>): string[] {
  return place === null ? tags : [place, ...tags]
}

export function isSameMood(one: Mood, other: Mood): boolean {
  return moodAxes.every((axis) => one[axis] === other[axis])
}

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
