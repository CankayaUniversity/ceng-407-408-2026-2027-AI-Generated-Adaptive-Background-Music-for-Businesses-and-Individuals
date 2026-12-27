import { expect, test } from 'vitest'

import { createListener, startListening } from './listener'
import { createSongs } from './songs'

test('a list starts at the chosen song and the next song is loaded', () => {
  const { readState, readQueue, takeCalls } = startListening('abc', 1)

  expect(readState().status).toBe('playing')
  expect(readQueue()).toBe('b|c')
  expect(takeCalls()).toEqual(['volume 0.7', 'start b 0', 'prepare c'])
})

test('previous starts the song again after three seconds', () => {
  const { player, listenTo, readQueue, readState } = startListening('abc', 1)

  listenTo(4)
  player.previous()

  expect([readQueue(), readState().position]).toEqual(['b|c', 0])

  player.previous()

  expect(readQueue()).toBe('a|bc')
})

test('the player pauses and continues at the same place', () => {
  const { player, readState, takeCalls } = startListening('ab')

  takeCalls()
  player.toggle()
  expect(readState().status).toBe('paused')

  player.toggle()
  expect(takeCalls()).toEqual(['pause', 'resume'])
})

test('an interrupted song waits and loads again at the same place', () => {
  const { player, hear, listenTo, readQueue, readState, takeCalls } = startListening('abc')

  listenTo(12)
  hear('interrupted')
  expect([readState().status, readQueue()]).toEqual(['paused', 'a|bc'])

  takeCalls()
  player.toggle()
  expect(takeCalls()).toEqual(['start a 12', 'prepare b'])
})

test('a blocked sound waits for the person', () => {
  const { player, hear, readState, takeCalls } = startListening('ab')

  hear('blocked')
  expect(readState().status).toBe('blocked')

  takeCalls()
  player.toggle()
  expect(takeCalls()).toEqual(['resume'])
})

test('the volume is loud again after a mute', () => {
  const { player, takeCalls } = startListening('a')

  takeCalls()
  player.setVolume(0.4)
  player.toggleMute()
  player.toggleMute()
  player.setVolume(0)
  player.toggleMute()

  expect(takeCalls()).toEqual(['volume 0.4', 'volume 0', 'volume 0.4', 'volume 0', 'volume 0.7'])
})

test('a song that is added to a silent player waits for the person', () => {
  const { player, readState, takeCalls } = createListener()

  player.addToQueue(createSongs('ab'))

  expect(readState().status).toBe('paused')
  expect(takeCalls()).toEqual([])
})

test('a reset stops the music and forgets the songs', () => {
  const { player, readState, readQueue, takeCalls } = startListening('ab')

  takeCalls()
  player.reset()

  expect([readQueue(), readState().status]).toEqual(['|', 'empty'])
  expect(takeCalls()[0]).toBe('stop')
})
