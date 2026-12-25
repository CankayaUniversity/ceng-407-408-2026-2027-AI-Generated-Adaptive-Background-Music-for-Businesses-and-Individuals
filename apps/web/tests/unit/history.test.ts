import { expect, test } from 'vitest'

import { groupByDay, nameDay } from '../../src/features/history/days'

test('plays of one day in Istanbul are together in their order', () => {
  const plays = [
    { played_at: '2026-02-28T21:05:00Z' },
    { played_at: '2026-02-28T20:55:00Z' },
    { played_at: '2026-02-27T21:00:00Z' },
    { played_at: '2025-02-28T06:00:00Z' },
  ]

  expect(groupByDay(plays)).toEqual([
    { day: '2026-03-01', plays: [plays[0]] },
    { day: '2026-02-28', plays: [plays[1], plays[2]] },
    { day: '2025-02-28', plays: [plays[3]] },
  ])
})

test.each([
  ['2026-03-01', 'today'],
  ['2026-02-28', 'yesterday'],
  ['2026-02-27', 'other'],
  ['2025-03-01', 'other'],
])('the day %s is %s', (day, name) => {
  expect(nameDay(day, new Date('2026-02-28T21:30:00Z'))).toBe(name)
})
