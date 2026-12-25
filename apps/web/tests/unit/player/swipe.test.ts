import { describe, expect, test } from 'vitest'

import { findSwipedSong } from '../../../src/features/player/swipe'

describe('a swipe to the side', () => {
  test.each([
    ['far to the left', { offset: -80, velocity: 0 }, 'next'],
    ['far to the right', { offset: 80, velocity: 0 }, 'previous'],
    ['short and fast', { offset: -20, velocity: -500 }, 'next'],
    ['short and slow', { offset: -79, velocity: -100 }, null],
    ['short and fast on the way back', { offset: -20, velocity: 600 }, null],
  ])('%s', (_, swipe, expected) => {
    expect(findSwipedSong(swipe)).toBe(expected)
  })
})
