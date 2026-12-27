import { expect, test } from 'vitest'

import { findMoodsOfDay } from '../../src/features/moods/day-moods'
import type { Schema } from '../../src/lib/api/schema-type'

function createMood(id: string, createdAt: string): Schema<'SavedMood'> {
  return {
    id,
    source: 'photo',
    created_at: createdAt,
    valence: 0,
    energy: 0,
    texture: 0,
    activity: 'quiet',
    place: null,
    name: '',
    summary: '',
    tags: [],
  }
}

test('the day has its own moods in the order of the time', () => {
  const evening = createMood('evening', '2026-03-02T18:00:00Z')
  const afterMidnight = createMood('after midnight', '2026-03-01T21:30:00Z')
  const beforeMidnight = createMood('before midnight', '2026-03-01T20:30:00Z')

  const day = findMoodsOfDay([evening, afterMidnight, beforeMidnight], evening)

  expect(day.map(({ id }) => id)).toEqual(['after midnight', 'evening'])
})
