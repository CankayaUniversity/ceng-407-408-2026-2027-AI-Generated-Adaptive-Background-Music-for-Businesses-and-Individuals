import { expect, test } from 'vitest'

import { ConnectionProblem } from '../../../src/lib/api/problem'
import { createLikesStore } from '../../../src/lib/player/likes-store'
import { startListening } from './listener'
import { createSong } from './songs'

const song = createSong('a')

function createLikes(...problems: Error[]) {
  const saved: boolean[] = []

  const store = createLikesStore((_, isLiked) => {
    const problem = problems.shift()

    saved.push(isLiked)

    return problem ? Promise.reject(problem) : Promise.resolve()
  })

  return {
    saved,
    toggle: () => store.getState().toggleLike(song),
    read: () => store.getState().likes.a,
  }
}

test('a like changes at once', async () => {
  const { toggle, read } = createLikes()
  const work = toggle()

  expect(read()).toEqual({ isLiked: true, savedLike: false })

  await work

  expect(read()).toEqual({ isLiked: true, savedLike: true })
})

test('a like that is not saved goes back, and the next one works', async () => {
  const problem = new ConnectionProblem()
  const { toggle, read } = createLikes(problem)

  await expect(toggle()).rejects.toBe(problem)
  expect(read()).toEqual({ isLiked: false, savedLike: false })

  await toggle()
  expect(read()).toEqual({ isLiked: true, savedLike: true })
})

test('fast changes are saved in sequence and the last one wins', async () => {
  const { saved, toggle, read } = createLikes()

  await Promise.all([toggle(), toggle(), toggle(), toggle()])

  expect(read()).toEqual({ isLiked: false, savedLike: false })
  expect(saved).toEqual([true, false])
})

test('the songs of the player know a saved like', () => {
  const { player, readState } = startListening('aba')

  player.likeSong('a', true)

  const { current, upcoming } = readState().queue

  expect([current, ...upcoming].map((entry) => entry?.song.is_liked)).toEqual([true, false, true])
})
