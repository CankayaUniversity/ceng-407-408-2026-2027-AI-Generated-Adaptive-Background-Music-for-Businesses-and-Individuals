import type { Mood } from '@/lib/mood'

type StartingPoint = {
  name: 'eveningLounge' | 'focus' | 'lateNightBar' | 'lunchRush' | 'morningCoffee'
  mood: Mood
}

export const startingPoints: StartingPoint[] = [
  { name: 'morningCoffee', mood: { valence: 0.5, energy: -0.3, texture: -0.6 } },
  { name: 'lunchRush', mood: { valence: 0.6, energy: 0.6, texture: 0.1 } },
  { name: 'eveningLounge', mood: { valence: 0.4, energy: -0.1, texture: -0.3 } },
  { name: 'lateNightBar', mood: { valence: 0.2, energy: 0.5, texture: 0.7 } },
  { name: 'focus', mood: { valence: 0.1, energy: -0.6, texture: 0.2 } },
]
