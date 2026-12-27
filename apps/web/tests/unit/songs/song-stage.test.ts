import { expect, test } from 'vitest'

import { findStage } from '../../../src/features/songs/song-stage'
import type { Schema } from '../../../src/lib/api/schema-type'
import { isInWork } from '../../../src/lib/song-status'

const status: Schema<'SongStatus'> = {
  id: 'song',
  title: 'Rain',
  genre: null,
  created_at: '2026-12-01T10:00:00Z',
  state: 'waiting',
  failure: null,
  place_in_line: 1,
  seconds_left: null,
  song: null,
  valence: 0,
  energy: 0,
  texture: 0,
}

const planned: Schema<'PlannedSong'> = {
  number: 1,
  title: 'Rain',
  description: 'Soft piano.',
  genre: 'jazz',
  tempo: 80,
  tags: [],
  status: null,
}

test('a song that nobody made or that the person canceled can be made', () => {
  expect(findStage(planned).name).toBe('planned')

  expect(findStage({ ...planned, status: { ...status, state: 'canceled' } }).name).toBe('planned')
})

test('a song that did not work out has a reason', () => {
  const failed = { ...status, state: 'failed', failure: 'artist_name' } as const

  expect(findStage({ ...planned, status: failed })).toEqual({
    name: 'failed',
    reason: 'artist_name',
  })
})

test('a song with an unknown end can be made again', () => {
  const inReview = { ...status, state: 'needs_review' } as const

  expect(findStage({ ...planned, status: inReview })).toEqual({ name: 'failed', reason: 'other' })
})

test('only a waiting song and a working song are in work', () => {
  expect(isInWork(status)).toBe(true)
  expect(isInWork({ ...status, state: 'working' })).toBe(true)
  expect(isInWork({ ...status, state: 'ready' })).toBe(false)
  expect(isInWork({ ...status, state: 'needs_review' })).toBe(false)
})
