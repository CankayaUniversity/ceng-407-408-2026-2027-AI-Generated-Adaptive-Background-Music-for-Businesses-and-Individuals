import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { startListening } from './listener'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

test('a play counts one time after thirty seconds', () => {
  const { counted, listenTo } = startListening('a')

  listenTo(29)
  expect(counted).toEqual([])

  listenTo(30)
  listenTo(70)
  expect(counted).toEqual(['a'])
})

test('skipped seconds do not count', () => {
  const { player, counted, listenTo } = startListening('a')

  listenTo(5)
  player.seek(100)
  listenTo(101)
  expect(counted).toEqual([])

  player.seek(0)
  listenTo(24)
  expect(counted).toEqual(['a'])
})

test('each start of a song counts again', () => {
  const { player, counted, hear, listenTo } = startListening('a')

  player.setRepeat('one')
  listenTo(31)
  hear('ended')
  hear('playing')
  listenTo(31)

  expect(counted).toEqual(['a', 'a'])
})

test('a visitor has no counted plays', () => {
  const { player, counted, listenTo } = startListening('a')

  player.setPreferences(null)
  listenTo(31)

  expect(counted).toEqual([])
})

test('the sleep timer fades the music slowly and pauses it', () => {
  const { player, readState, takeCalls } = startListening('ab')

  takeCalls()
  player.setSleepTimer('15')
  vi.advanceTimersByTime(15 * 60_000 - 20_001)
  expect(takeCalls()).toEqual(['loud'])

  vi.advanceTimersByTime(1)
  expect(takeCalls()).toEqual(['quiet 20'])
  expect(readState().status).toBe('playing')

  vi.advanceTimersByTime(20_000)
  expect(takeCalls()).toEqual(['pause', 'loud'])
  expect(readState()).toMatchObject({ status: 'paused', sleep: 'off' })
})

test('a sleep timer that is off changes nothing', () => {
  const { player, readState } = startListening('ab')

  player.setSleepTimer('30')
  player.setSleepTimer('off')
  vi.advanceTimersByTime(60 * 60_000)

  expect(readState().status).toBe('playing')
})

test('the music sleeps at the end of the song, without a change to the next one', () => {
  const { player, hear, listenTo, readState, readQueue, takeCalls } = startListening('ab', 0, {
    crossfade_seconds: 12,
  })

  takeCalls()
  player.setSleepTimer('song')
  listenTo(105)
  listenTo(112)
  expect(takeCalls()).toEqual(['loud', 'quiet 15'])

  hear('ended')
  expect(readQueue()).toBe('b|')
  expect(readState()).toMatchObject({ status: 'paused', sleep: 'off' })
})

test('the end of the song is loud again after a pause and fades in the time that is left', () => {
  const { player, hear, listenTo, takeCalls } = startListening('ab')

  player.setSleepTimer('song')
  listenTo(105)
  player.pause()
  takeCalls()

  player.toggle()
  hear('playing')
  listenTo(106)

  expect(takeCalls()).toEqual(['loud', 'resume', 'quiet 14'])
})
