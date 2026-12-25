import { expect, test } from 'vitest'

import { startListening } from './listener'

test('without repeat the music ends at the start of the last song', async () => {
  const { player, hear, readState, readQueue, takeCalls } = startListening('ab')

  hear('ended')
  hear('playing')
  hear('ended')

  await expect.poll(() => readState().status).toBe('paused')
  expect([readQueue(), readState().position]).toEqual(['b|', 0])

  takeCalls()
  player.toggle()

  expect(takeCalls()).toEqual(['start b 0', 'prepare '])
})

test('repeat all starts the list again', () => {
  const { player, hear, readQueue, takeCalls } = startListening('ab', 1)

  takeCalls()
  player.setRepeat('all')
  expect(takeCalls()).toEqual(['prepare a'])

  hear('ended')
  expect(readQueue()).toBe('a|b')
})

test('repeat one plays the same song, and next goes to the next one', () => {
  const { player, hear, readQueue, takeCalls } = startListening('ab')

  player.setRepeat('one')
  hear('ended')

  expect(readQueue()).toBe('a|b')
  expect(takeCalls()).toContain('prepare ')

  player.next()
  expect(readQueue()).toBe('b|')
})

test('shuffle plays each song one time and repeat all makes a new round', () => {
  const { player, hear, readQueue } = startListening('abcdef', 2)
  const heard: string[] = []

  player.setShuffle(true)
  player.setRepeat('all')

  for (let step = 0; step < 12; step += 1) {
    heard.push(readQueue().charAt(0))
    hear('ended')
    hear('playing')
  }

  expect(heard.slice(0, 6).sort().join('')).toBe('abcdef')
  expect(heard.slice(6).sort().join('')).toBe('abcdef')
})

test('the next song fades in when it is loaded', () => {
  const { listenTo, readQueue, takeCalls } = startListening('abc', 0, { crossfade_seconds: 12 })

  takeCalls()
  listenTo(107)
  expect(takeCalls()).toEqual([])

  listenTo(109)
  expect(takeCalls()).toEqual(['fade b 11', 'prepare c'])
  expect(readQueue()).toBe('b|c')
})

test('a song that is not loaded does not fade in', () => {
  const { listenTo, loseConnection, readQueue } = startListening('ab', 0, { crossfade_seconds: 12 })

  loseConnection()
  listenTo(110)

  expect(readQueue()).toBe('a|b')
})

test('a broken song is skipped, and three in sequence stop the music', () => {
  const { player, hear, readState, readQueue } = startListening('abcdef')

  hear('failed')
  hear('failed')
  hear('playing')
  hear('failed')
  hear('failed')
  expect([readQueue(), readState().status]).toEqual(['e|f', 'loading'])

  hear('failed')
  expect([readQueue(), readState().status]).toEqual(['c|def', 'failed'])

  player.toggle()
  expect(readState().status).toBe('loading')
})

test('a lost connection keeps the song and its position', () => {
  const { player, hear, listenTo, readState, readQueue, takeCalls } = startListening('abcde')

  listenTo(80)
  hear('failed')
  hear('failed')
  hear('failed')

  expect([readQueue(), readState().status, readState().position]).toEqual(['a|bcde', 'failed', 80])

  takeCalls()
  player.toggle()
  expect(takeCalls()).toEqual(['start a 80', 'prepare b'])
})

test('a song that fails after a pause stays silent and loads again later', () => {
  const { player, hear, listenTo, readState, readQueue, takeCalls } = startListening('abc')

  listenTo(20)
  player.pause()
  takeCalls()
  hear('failed')

  expect([readQueue(), readState().status, readState().position]).toEqual(['a|bc', 'paused', 20])
  expect(takeCalls()).toEqual([])

  player.toggle()
  expect(takeCalls()).toEqual(['start a 20', 'prepare b'])
})
