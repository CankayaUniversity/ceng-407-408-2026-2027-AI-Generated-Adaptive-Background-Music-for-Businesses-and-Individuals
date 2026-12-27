import type { Mood } from '@/lib/mood'

import type { PaletteName } from './palettes'

export function choosePalettes({ valence, texture, energy }: Mood): readonly PaletteName[] {
  if (texture > 0.5) {
    return energy > 0
      ? ['electric', 'neon', 'bubblegum', 'acid']
      : ['neon', 'plum', 'harbour', 'dawn']
  }

  if (energy > 0.25) {
    return valence > 0.1
      ? ['coral', 'sunflower', 'tropic', 'bubblegum', 'electric']
      : ['crimson', 'steel', 'ember', 'acid', 'neon']
  }

  if (valence < -0.1) {
    return ['harbour', 'plum', 'fog', 'slate', 'wine']
  }

  return ['sage', 'sand', 'sky', 'dawn', 'mint', 'fog']
}
