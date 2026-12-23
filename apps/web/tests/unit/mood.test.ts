import { expect, test } from 'vitest'

import { chooseCoverColor } from '../../src/components/cover-color'
import { findMoodLevel } from '../../src/lib/mood'

test.each([
  [-1, 'veryLow'],
  [-0.6, 'veryLow'],
  [-0.5, 'low'],
  [-0.3, 'low'],
  [-0.2, 'middle'],
  [0, 'middle'],
  [0.2, 'middle'],
  [0.3, 'high'],
  [0.5, 'high'],
  [0.6, 'veryHigh'],
  [1, 'veryHigh'],
])('the score %d has the level %s', (value, level) => {
  expect(findMoodLevel(value)).toBe(level)
})

test.each([
  [{ valence: 0, energy: 0, texture: 0.9 }, 'violet'],
  [{ valence: 0.6, energy: 0.8, texture: 0 }, 'yellow'],
  [{ valence: -0.4, energy: 0.8, texture: 0 }, 'orange'],
  [{ valence: -0.4, energy: 0, texture: 0 }, 'teal'],
  [{ valence: 0.4, energy: -0.6, texture: 0 }, 'green'],
  [{ valence: 0.4, energy: 0, texture: 0 }, 'blue'],
])('a cover for %o is %s', (mood, color) => {
  expect(chooseCoverColor(mood)).toBe(color)
})
