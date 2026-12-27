import type { Mood } from '@/lib/mood'

import type { Dice } from './dice'
import type { Tones } from './palettes'

export type CoverPart = 'back' | 'bounce' | 'drift' | 'float' | 'pulse'

export type CoverShape = {
  path: string
  color: string
  line?: number
  opacity?: number
  part?: CoverPart
}

export type SceneParts = {
  dice: Dice
  tones: Tones
  mood: Mood
}

export type Scene = (parts: SceneParts) => CoverShape[]
