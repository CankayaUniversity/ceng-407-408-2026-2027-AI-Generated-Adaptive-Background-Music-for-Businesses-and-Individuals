import { expect, test } from 'vitest'

import {
  createWishes,
  readWishes,
  startFromMood,
  writePlan,
} from '../../../src/features/songs/wishes'
import type { Schema } from '../../../src/lib/api/schema-type'

const room = {
  valence: 0.4,
  energy: -0.3,
  texture: -0.5,
  place: 'Tea garden',
  name: 'Warm calm',
  summary: 'A warm room.',
  tags: ['warm'],
}

const plan: Schema<'Plan'> = {
  id: 'plan',
  created_at: '2026-12-01T10:00:00Z',
  state: 'ready',
  failure: null,
  songs: [],
  valence: 0.4,
  energy: -0.3,
  texture: -0.5,
  mood_name: 'Warm calm',
  place: 'Tea garden',
  summary: 'A warm room.',
  tags: ['warm'],
  wish: 'Rain',
  instrumental: false,
  length_ms: 60_000,
}

test('the first wishes come from the latest mood, or from the middle of the bars', () => {
  expect(createWishes(room)).toMatchObject({ mood: { valence: 0.4 }, room, hasVocals: false })
  expect(createWishes(undefined)).toMatchObject({ mood: { valence: 0, energy: 0 }, room: null })
})

test('a plan gives back the wishes that made it', () => {
  const wishes = readWishes(plan)

  expect(wishes).toMatchObject({ room, words: 'Rain', hasVocals: true, length: '1' })

  expect(writePlan(wishes)).toEqual({
    valence: 0.4,
    energy: -0.3,
    texture: -0.5,
    mood_name: 'Warm calm',
    place: 'Tea garden',
    summary: 'A warm room.',
    tags: ['warm'],
    wish: 'Rain',
    instrumental: false,
    length_ms: 60_000,
  })
})

test('a plan with moved bars keeps the words of its room', () => {
  const again = writePlan(readWishes({ ...plan, valence: 1 }))

  expect(again).toMatchObject({ valence: 1, summary: 'A warm room.', tags: ['warm'] })
})

test('a plan for a chosen place keeps the place without a room', () => {
  const plain = { ...plan, mood_name: null, summary: null, tags: null, place: 'Late-night bar' }
  const wishes = readWishes(plain)

  expect(wishes).toMatchObject({ room: null, place: 'Late-night bar' })
  expect(writePlan(wishes)).toMatchObject({ mood_name: null, place: 'Late-night bar' })
})

test('a moved bar keeps the place of its room and no other place', () => {
  const mood = { valence: 1, energy: 1, texture: 1 }

  expect(startFromMood(mood, room)).toEqual({ mood, room, place: 'Tea garden' })
  expect(startFromMood(mood, null)).toEqual({ mood, room: null, place: null })
})

test('a plan without a photo has no room', () => {
  expect(readWishes({ ...plan, mood_name: null, summary: null, tags: null }).room).toBeNull()
})
