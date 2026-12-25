import type { Mood } from '@/lib/mood'

export type CoverColor = 'blue' | 'green' | 'orange' | 'teal' | 'violet' | 'yellow'

type CoverTones = Record<'deep' | 'light' | 'soft' | 'strong', string>

export const coverTones: Record<CoverColor, CoverTones> = {
  blue: { light: '#dbecff', soft: '#78beff', strong: '#2694fe', deep: '#004cbc' },
  green: { light: '#d6fee4', soft: '#8ef7aa', strong: '#24bb5e', deep: '#138546' },
  orange: { light: '#ffe6cf', soft: '#fdb876', strong: '#fd9537', deep: '#d66100' },
  teal: { light: '#d7fcf8', soft: '#6ce6d8', strong: '#0db7af', deep: '#0c9293' },
  violet: { light: '#e8e8fb', soft: '#b3b0fe', strong: '#9081ff', deep: '#6b1efd' },
  yellow: { light: '#fdf6ba', soft: '#fcec85', strong: '#fbce03', deep: '#d69804' },
}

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
