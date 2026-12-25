import { expect, test } from 'vitest'

import { readSavedPlayer, writeSavedPlayer } from '../../../src/lib/player/saved-player'
import { createListener } from './listener'
import { createSongs } from './songs'

test('the queue, the position and the choices come back', () => {
  const { player, listenTo, readState, readQueue } = createListener()

  player.setRepeat('all')
  player.setVolume(0.3)
  player.play(createSongs('abc'), 1)
  listenTo(42)

  const saved = readSavedPlayer(writeSavedPlayer({ ...player, ...readState() }))
  const later = createListener()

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

test.each(['', 'null', '[]', '{"queue":{}}', '{"queue":{"list":[{"key":1}]}}'])(
  'the saved text %j is not used',
  (text) => {
    expect(readSavedPlayer(text)).toBeNull()
  },
)
