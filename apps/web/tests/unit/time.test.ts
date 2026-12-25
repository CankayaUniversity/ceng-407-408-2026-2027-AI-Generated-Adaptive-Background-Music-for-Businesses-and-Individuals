import { expect, test } from 'vitest'

import { splitLength } from '../../src/lib/time'

test.each([
  [5, 0, 1],
  [600, 0, 10],
  [3570, 1, 0],
  [4320, 1, 12],
])('%i seconds are %i hours and %i minutes', (seconds, hours, minutes) => {
  expect(splitLength(seconds)).toEqual({ hours, minutes })
})
