import { expect, test } from 'vitest'

import { createListener, startListening } from './listener'
import { createSong, createSongs } from './songs'

test('the songs for the room take the next places and the current song goes on', () => {
  const { player, readQueue, takeCalls } = startListening('abc')

  takeCalls()
  player.followRoom(createSongs('xay'))

  expect(readQueue()).toBe('a|xy')
  expect(takeCalls()).toEqual(['prepare x'])
})

test('the songs for the room start when no music plays', () => {
  const { player, readQueue, readState } = createListener()

  player.followRoom(createSongs('xy'))

  expect(readQueue()).toBe('x|y')
  expect(readState().status).toBe('loading')
})

test('a pause of the person stays when the room changes', () => {
  const { player, readQueue, readState } = startListening('ab')

  player.followRoom(createSongs('x'))
  player.pause()
  player.followRoom(createSongs('yz'))

  expect(readQueue()).toBe('a|yz')
  expect(readState().status).toBe('paused')
})

test('the next songs stay when no song fits the room', () => {
  const { player, readQueue, readState } = startListening('abc')

  player.followRoom([])

  expect(readQueue()).toBe('a|bc')
  expect(readState().followsRoom).toBe(true)
})

test('a new room plays also songs that were heard before', () => {
  const { player, readQueue } = startListening('ab')

  player.followRoom(createSongs('xy'))
  player.next()
  player.followRoom(createSongs('ay'))

  expect(readQueue()).toBe('x|ay')
})

test.each([
  ['play', ({ player }) => player.play(createSongs('z'))],
  ['add', ({ player }) => player.addToQueue([createSong('z')])],
  ['play next', ({ player }) => player.playNext([createSong('z')])],
  ['clear', ({ player }) => player.clearQueue()],
] satisfies [string, (listener: ReturnType<typeof createListener>) => void][])(
  'the player leaves the room when the person changes the music: %s',
  (_, change) => {
    const listener = startListening('ab')

    listener.player.followRoom(createSongs('xy'))
    expect(listener.readState().followsRoom).toBe(true)

    change(listener)
    expect(listener.readState().followsRoom).toBe(false)
  },
)

test('the player stays in the room when the person pauses, continues or skips', () => {
  const { player, readState } = startListening('ab')

  player.followRoom(createSongs('xyz'))
  player.pause()
  player.resume()
  player.next()
  player.previous()

  expect(readState().followsRoom).toBe(true)
})
