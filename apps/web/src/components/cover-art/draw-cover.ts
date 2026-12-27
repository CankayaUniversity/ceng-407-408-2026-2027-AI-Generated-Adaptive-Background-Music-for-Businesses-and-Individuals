import { pickMood, type Mood } from '@/lib/mood'
import type { Schema } from '@/lib/api/schema-type'

import { choosePalettes } from './choose-palettes'
import { createDice } from './dice'
import { drawFields, drawHills, drawLeaves, drawSea, drawSunset } from './nature-scenes'
import { palettes, type Palette } from './palettes'
import { drawArches, drawBeams, drawKilim, drawRings, drawTiles } from './pattern-scenes'
import type { CoverShape, Scene } from './scene'
import {
  drawBars,
  drawBlocks,
  drawBolts,
  drawBubbles,
  drawOrbits,
  drawStrings,
} from './sound-scenes'

type Genre = Schema<'Genre'>

export type CoverSong = Mood & {
  id: string
  genre: Genre
}

export type CoverDrawing = Pick<Palette, 'sky' | 'wash'> & {
  shapes: CoverShape[]
}

const scenes: Record<Genre, Scene> = {
  acoustic: drawHills,
  ambient: drawSea,
  anatolian: drawKilim,
  bossa_nova: drawLeaves,
  classical: drawStrings,
  electronic: drawOrbits,
  folk: drawFields,
  funk: drawTiles,
  hip_hop: drawBlocks,
  house: drawBars,
  indie: drawBubbles,
  jazz: drawArches,
  lofi: drawSunset,
  pop: drawBeams,
  rock: drawBolts,
  soul: drawRings,
}

export function drawCover(song: CoverSong): CoverDrawing {
  const mood = pickMood(song)
  const dice = createDice(song.id)
  const names = choosePalettes(mood)
  const { sky, wash, tones } = palettes[names[Math.floor(dice() * names.length)] ?? 'sky']

  return { sky, wash, shapes: scenes[song.genre]({ dice, tones, mood }) }
}
