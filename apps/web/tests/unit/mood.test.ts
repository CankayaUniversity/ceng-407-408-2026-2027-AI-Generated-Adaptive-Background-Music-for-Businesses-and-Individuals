import { expect, test } from 'vitest'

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
