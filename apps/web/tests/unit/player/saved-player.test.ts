import { expect, test } from 'vitest'

import { readSavedPlayer, writeSavedPlayer } from '../../../src/lib/player/saved-player'
import { createListener, startListening } from './listener'
import { createSongs } from './songs'

test('the queue, the position and the choices come back', () => {
  const { player, listenTo, readState, readQueue } = createListener()

  player.setRepeat('all')
  player.setVolume(0.3)
  player.play(createSongs('abc'), 1, 'playlist')
  listenTo(42)

  const saved = readSavedPlayer(writeSavedPlayer({ ...player, ...readState() }))
  const later = createListener()

  expect(saved?.source).toBe('playlist')

  if (saved) {
    later.player.restore(saved)
  }

  expect(later.readQueue()).toBe(readQueue())

  expect(later.readState()).toMatchObject({
    status: 'paused',
    position: 42,
    length: 120,
    repeat: 'all',
    volume: 0.3,
  })

  later.player.toggle()
  expect(later.takeCalls()).toEqual(['volume 0.3', 'start b 42', 'prepare c'])
})

test('a queue saved before sources were recorded resumes without a source', () => {
  const { listenTo, readState } = startListening('abc', 1)

  listenTo(17)

  const { queue, position, volume, isMuted, isShuffled, repeat } = readState()
  const earlier = { queue, position, volume, isMuted, isShuffled, repeat }

  expect(readSavedPlayer(JSON.stringify(earlier))).toEqual({ ...earlier, source: null })
  expect(readSavedPlayer(JSON.stringify({ ...earlier, source: 42 }))).toBeNull()
})

test.each(['', 'null', '[]', '{"queue":{}}', '{"queue":{"list":[{"key":1}]}}'])(
  'the saved text %j is not used',
  (text) => {
    expect(readSavedPlayer(text)).toBeNull()
  },
)
