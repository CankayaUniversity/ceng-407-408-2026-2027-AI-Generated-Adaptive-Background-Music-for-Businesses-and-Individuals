import type { Mood } from '@/lib/mood'

export type CoverColor = 'blue' | 'green' | 'orange' | 'teal' | 'violet' | 'yellow'

export function chooseCoverColor({ valence, texture, energy }: Mood): CoverColor {
  if (texture > 0.4) {
    return 'violet'
  }

  if (energy > 0.4) {
    return valence > 0.3 ? 'yellow' : 'orange'
  }

  if (valence < 0) {
    return 'teal'
  }

  return energy < -0.3 ? 'green' : 'blue'
}
