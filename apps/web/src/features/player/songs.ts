import type { Mood } from '@/lib/mood'

export const songNames = ['morning', 'noon', 'evening', 'rain', 'weekend', 'closing'] as const

export type SongName = (typeof songNames)[number]

export const songMoods: Record<SongName, Mood> = {
  morning: { valence: 0.5, texture: -0.6, energy: -0.5 },
  noon: { valence: 0.6, texture: -0.3, energy: 0.3 },
  evening: { valence: -0.3, texture: -0.5, energy: -0.4 },
  rain: { valence: -0.6, texture: -0.8, energy: -0.8 },
  weekend: { valence: 0.7, texture: 0.6, energy: 0.8 },
  closing: { valence: 0.1, texture: -0.7, energy: -0.6 },
}

export const lyricTimes = [0, 6, 12, 18] as const

export const lyricLines = ['first', 'second', 'third', 'fourth'] as const

export const genres = ['acoustic', 'ambient', 'electronic', 'jazz'] as const

export type Genre = (typeof genres)[number]

export const songGenres: Record<SongName, Genre> = {
  morning: 'acoustic',
  noon: 'jazz',
  evening: 'jazz',
  rain: 'ambient',
  weekend: 'electronic',
  closing: 'acoustic',
}
