import { expect, test } from 'vitest'

import { changePlaylist, emptyPlaylist, findUpcoming } from '../../src/features/player/playlist'

const playing = changePlaylist(emptyPlaylist, { type: 'play', song: 'noon' })

test('a queued song plays first and the list goes on after it', () => {
  const queued = changePlaylist(playing, { type: 'enqueue', song: 'closing' })
  const first = changePlaylist(queued, { type: 'next' })
  const second = changePlaylist(first, { type: 'next' })

  expect([first.current, second.current]).toEqual(['closing', 'evening'])
})

test('previous goes to the song before', () => {
  expect(changePlaylist(playing, { type: 'previous' }).current).toBe('morning')
})

test('without repeat the list ends', () => {
  const last = changePlaylist(emptyPlaylist, { type: 'play', song: 'closing' })
  const once = changePlaylist({ ...last, repeat: 'off' }, { type: 'next' })

  expect([once.current, findUpcoming(once)]).toEqual(['closing', []])
})

test('the last played song is first in the history, one time', () => {
  const other = changePlaylist(playing, { type: 'play', song: 'rain' })
  const again = changePlaylist(other, { type: 'play', song: 'noon' })

  expect(again.played).toEqual(['noon', 'rain'])
})
