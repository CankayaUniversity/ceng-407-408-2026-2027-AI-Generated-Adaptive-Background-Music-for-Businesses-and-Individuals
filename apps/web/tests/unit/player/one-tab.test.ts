import { afterEach, expect, test, vi } from 'vitest'

import { playInOneTab } from '../../../src/lib/player/one-tab'
import { createListener } from './listener'
import { createSongs } from './songs'

const tabs: (() => void)[] = []

function openTab() {
  const listener = createListener()

  tabs.push(playInOneTab(listener.store))

  return listener
}

afterEach(() => tabs.splice(0).forEach((close) => close()))

test('the last tab that starts a song plays, also when its sound comes later', async () => {
  const first = openTab()
  const second = openTab()

  first.player.play(createSongs('ab'))
  await vi.waitFor(() => expect(second.readState().status).toBe('empty'))

  second.player.play(createSongs('cd'))
  await vi.waitFor(() => expect(first.readState().status).toBe('paused'))

  second.hear('playing')

  expect(second.readState().status).toBe('playing')
})
