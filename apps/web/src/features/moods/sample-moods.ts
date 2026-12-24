import type { Mood } from '@/lib/mood'

type MoodPoint = { time: string; mood: Mood }

export const latestMood: Mood = { valence: 0.68, energy: 0.34, texture: -0.41 }

export const moodHistory: MoodPoint[] = [
  { time: '09:00', mood: { valence: 0.1, energy: -0.6, texture: -0.7 } },
  { time: '11:00', mood: { valence: 0.35, energy: -0.1, texture: -0.5 } },
  { time: '13:00', mood: { valence: 0.6, energy: 0.7, texture: 0.1 } },
  { time: '15:00', mood: { valence: 0.45, energy: 0.2, texture: -0.2 } },
  { time: '17:00', mood: { valence: 0.3, energy: -0.2, texture: -0.4 } },
  { time: '19:00', mood: { valence: 0.55, energy: 0.1, texture: -0.3 } },
  { time: '21:00', mood: latestMood },
]
