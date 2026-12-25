import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { keepPlayer } from '../../../src/lib/player/keep-player'
import { createListener } from './listener'
import { createSongs } from './songs'

import { allowSaving } from '../allow-saving'

const saved = new Map<string, string>()

function openTab() {
  const listener = createListener()

  keepPlayer(listener.store, null)

  return listener
}

beforeEach(() => {
  saved.clear()
  allowSaving()

  vi.stubGlobal('window', {
    addEventListener: () => undefined,
    localStorage: {
      getItem: (name: string) => saved.get(name) ?? null,
      setItem: (name: string, text: string) => saved.set(name, text),
    },
  })
})

afterEach(() => vi.unstubAllGlobals())

test('a chosen song is saved before it plays', () => {
  const { player } = openTab()

  player.play(createSongs('abc'))
  player.next()

  expect(openTab().readQueue()).toBe('b|c')
})

test('a skipped song is saved only when the next one plays', () => {
  const { player, hear, readQueue } = openTab()

  player.play(createSongs('abc'))
  hear('failed')

  expect(readQueue()).toBe('b|c')
  expect(openTab().readQueue()).toBe('a|bc')

  hear('playing')

  expect(openTab().readQueue()).toBe('b|c')
})

test('a pause during the search for a song that plays saves all later changes', () => {
  const { player, hear } = openTab()

  player.play(createSongs('abc'))
  hear('failed')
  player.pause()
  player.setVolume(0.2)

  const later = openTab()

  expect([later.readQueue(), later.readState().volume]).toEqual(['b|c', 0.2])
})
