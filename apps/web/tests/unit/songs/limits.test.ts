import { expect, test } from 'vitest'

import { countPossibleSongs } from '../../../src/features/songs/count-possible-songs'
import { findTimeLeft } from '../../../src/components/song-status/find-time-left'

const allowance = { each_day: 10, left_today: 10, in_line: 0, in_line_at_most: 3 }

test.each([
  [{}, 3],
  [{ in_line: 2 }, 1],
  [{ in_line: 3 }, 0],
  [{ in_line: 4 }, 0],
  [{ left_today: 1 }, 1],
  [{ left_today: 0 }, 0],
])('with %o the person can make %i songs now', (change, count) => {
  expect(countPossibleSongs({ ...allowance, ...change })).toBe(count)
})

test.each([
  [0, { unit: 'soon' }],
  [12, { unit: 'seconds', count: 20 }],
  [50, { unit: 'seconds', count: 50 }],
  [55, { unit: 'minutes', count: 1 }],
  [130, { unit: 'minutes', count: 2 }],
])('%i seconds become a calm time', (seconds, time) => {
  expect(findTimeLeft(seconds)).toEqual(time)
})
