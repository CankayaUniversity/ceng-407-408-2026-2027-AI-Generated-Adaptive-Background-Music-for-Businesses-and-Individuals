import { describe, expect, test } from 'vitest'

import { drawCover, type CoverSong } from '../../src/components/cover-art/draw-cover'
import { genres } from '../../src/lib/choices'

const moods = [
  { valence: 0, texture: 0, energy: 0 },
  { valence: 1, texture: 1, energy: 1 },
  { valence: -1, texture: -1, energy: -1 },
  { valence: 1, texture: -1, energy: 1 },
  { valence: -1, texture: 1, energy: -1 },
]

function createSong(changes: Partial<CoverSong> = {}): CoverSong {
  return { id: 'song', genre: 'jazz', valence: 0.2, texture: -0.4, energy: 0.6, ...changes }
}

test('a song has the same cover each time', () => {
  expect(drawCover(createSong())).toEqual(drawCover(createSong()))
})

test('two songs with the same genre and mood have different covers', () => {
  const covers = ['one', 'two', 'three', 'four'].map((id) => drawCover(createSong({ id })))
  const drawings = new Set(covers.map(({ sky, shapes }) => JSON.stringify([sky, shapes])))

  expect(drawings.size).toBe(covers.length)
})

describe.each(genres)('a cover of the genre %s', (genre) => {
  test.each(moods)('has only complete shapes for the mood %o', (mood) => {
    const { shapes, sky, wash } = drawCover(createSong({ genre, ...mood }))

    expect(shapes.length).toBeGreaterThan(0)
    expect(shapes.every(({ path }) => /^M/.test(path) && !/NaN|undefined/.test(path))).toBe(true)

    expect([...sky, wash.light, wash.dark].every((color) => /^#[\da-f]{6}$/i.test(color))).toBe(
      true,
    )
  })
})
