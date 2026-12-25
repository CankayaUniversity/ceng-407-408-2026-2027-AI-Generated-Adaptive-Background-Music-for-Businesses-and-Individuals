import { expect, test } from 'vitest'

import { findRequestId } from '../../../src/features/songs/request-ids'

const attempt = { planId: 'plan', number: 1, lastSongId: undefined }

test('the same song of a plan keeps its request id', () => {
  expect(findRequestId(attempt)).toBe(findRequestId({ ...attempt }))
})

test('a new attempt after an ended song gets a new request id', () => {
  const first = findRequestId(attempt)
  const second = findRequestId({ ...attempt, lastSongId: 'failed song' })

  expect(second).not.toBe(first)
  expect(findRequestId({ ...attempt, lastSongId: 'failed song' })).toBe(second)
})

test('each song of each plan has its own request id', () => {
  const ids = [
    attempt,
    { ...attempt, number: 2 },
    { ...attempt, planId: 'other plan' },
    { ...attempt, planId: 'other plan', number: 2 },
  ].map(findRequestId)

  expect(new Set(ids).size).toBe(ids.length)
})
