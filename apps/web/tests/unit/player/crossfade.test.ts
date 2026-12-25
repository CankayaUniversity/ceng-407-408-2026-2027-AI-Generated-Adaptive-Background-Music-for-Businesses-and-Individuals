import { expect, test } from 'vitest'

import { drawFade, findFadeSeconds, isFadeDue } from '../../../src/lib/player/crossfade'

test.each([
  [107, 12, false],
  [108, 12, true],
  [119, 12, true],
  [119, 0, false],
  [120, 12, false],
])('at %d seconds of 120, a fade of %d seconds is due: %s', (position, seconds, isDue) => {
  expect(isFadeDue({ position, length: 120 }, seconds)).toBe(isDue)
})

test('a fade is never longer than half of the song', () => {
  expect(findFadeSeconds({ position: 0, length: 16 }, 12)).toBe(8)
  expect(isFadeDue({ position: 7, length: 16 }, 12)).toBe(false)
})

test('two songs have the same power together during the fade', () => {
  const rising = drawFade('in')
  const falling = drawFade('out')
  const powers = [...rising].map((level, step) => level ** 2 + (falling[step] ?? 0) ** 2)

  expect(rising[0]).toBe(0)
  expect(falling[0]).toBe(1)
  expect(powers.every((power) => Math.abs(power - 1) < 0.001)).toBe(true)
})
