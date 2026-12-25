import { expect, test } from 'vitest'

import { createListener, startListening } from './listener'
import { createSongs } from './songs'

test('similar songs follow the last song, without the songs that were played', async () => {
  const listener = createListener({ plays_similar_songs: true })

  listener.similar.b = { kind: 'done', data: createSongs('abcd') }
  listener.player.play(createSongs('ab'))
  listener.hear('playing')
  listener.hear('ended')

  await expect.poll(listener.readQueue).toBe('b|cd')
  expect(listener.takeCalls().at(-1)).toBe('prepare c')
})

test('the player waits for similar songs at the end of the last song', async () => {
  const listener = createListener({ plays_similar_songs: true })

  listener.similar.a = { kind: 'done', data: createSongs('c') }
  listener.player.play(createSongs('a'))
  listener.hear('playing')
  listener.hear('ended')
  expect(listener.readState().status).toBe('loading')

  await expect.poll(listener.readQueue).toBe('c|')
})

test('a lost connection at the end of the queue is told to the person', async () => {
  const listener = createListener({ plays_similar_songs: true })

  listener.similar.a = { kind: 'failed' }
  listener.player.play(createSongs('a'))
  listener.hear('playing')
  listener.hear('ended')

  await expect.poll(() => listener.readState().status).toBe('failed')
})

test('no similar songs come when the person does not want them', async () => {
  const listener = startListening('a')

  listener.similar.a = { kind: 'done', data: createSongs('c') }
  listener.hear('ended')

  await expect.poll(() => listener.readState().status).toBe('paused')
  expect(listener.readQueue()).toBe('a|')
})
