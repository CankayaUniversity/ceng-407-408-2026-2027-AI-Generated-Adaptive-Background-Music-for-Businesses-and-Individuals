import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { createSongs } from './player/songs'

import { allowSaving } from './allow-saving'

const saved = new Map<string, string>()
const goTo = vi.fn<(address: string) => void>()
const answer = vi.fn<() => Response>()

class RequestOfPage extends Request {
  constructor(address: string, options: RequestInit) {
    super(new URL(address, 'http://localhost'), options)
  }
}

function refuse(status: number, code: string) {
  return new Response(JSON.stringify({ code, message: '' }), { status })
}

async function openTab(owner: string | null) {
  vi.resetModules()

  const { player } = await import('../../src/lib/player/player')
  const { keepPlayer } = await import('../../src/lib/player/keep-player')
  const { forgetOtherPeople } = await import('../../src/lib/own-storage')
  const searches = await import('../../src/lib/recent-searches')
  const { leaveWithOtherTabs, logOut } = await import('../../src/lib/session/log-out')

  forgetOtherPeople(owner)
  searches.openSearches(owner)
  keepPlayer(player, owner)

  return {
    logOut,
    player: player.getState(),
    rememberSearch: searches.rememberSearch,
    stopListening: leaveWithOtherTabs(),
    readSong: () => player.getState().queue.current?.song.id,
  }
}

async function openUsedTab(owner: string) {
  const tab = await openTab(owner)

  tab.player.addToQueue(createSongs('ab'))
  tab.rememberSearch('rain')

  return tab
}

beforeEach(() => {
  saved.clear()
  allowSaving()
  goTo.mockReset()
  answer.mockReset()

  vi.stubGlobal('fetch', () => Promise.resolve(answer()))
  vi.stubGlobal('Request', RequestOfPage)

  vi.stubGlobal('window', {
    addEventListener: () => undefined,
    location: { assign: goTo },
    localStorage: {
      get length() {
        return saved.size
      },
      key: (place: number) => [...saved.keys()][place] ?? null,
      getItem: (name: string) => saved.get(name) ?? null,
      setItem: (name: string, text: string) => saved.set(name, text),
      removeItem: (name: string) => saved.delete(name),
    },
  })
})

afterEach(() => vi.unstubAllGlobals())

test('the same person finds the queue again', async () => {
  const tab = await openUsedTab('ayse')
  const later = await openTab('ayse')

  expect([tab.readSong(), later.readSong()]).toEqual(['a', 'a'])

  tab.stopListening()
  later.stopListening()
})

test('the next person finds nothing after a session that ended by itself', async () => {
  const first = await openUsedTab('ayse')
  const next = await openTab('mehmet')

  expect(next.readSong()).toBeUndefined()
  expect(saved.size).toBe(0)

  first.player.setVolume(0.5)

  const later = await openTab('mehmet')

  expect(later.readSong()).toBeUndefined()

  first.stopListening()
  next.stopListening()
  later.stopListening()
})

test.each([
  ['a finished log out', () => new Response(null, { status: 204 })],
  ['an ended session', () => refuse(401, 'signed_out')],
  ['a closed account', () => refuse(403, 'blocked')],
])('%s leaves nothing on the device', async (_, makeAnswer) => {
  const tab = await openUsedTab('ayse')

  answer.mockImplementation(makeAnswer)
  await tab.logOut()

  expect(saved.size).toBe(0)
  expect(tab.readSong()).toBeUndefined()
  expect(goTo).toHaveBeenCalledWith('/')

  tab.stopListening()
})

test('a log out that did not work keeps the queue', async () => {
  const tab = await openUsedTab('ayse')

  answer.mockImplementation(() => refuse(500, 'unexpected'))

  await expect(tab.logOut()).rejects.toMatchObject({ status: 500 })
  expect(tab.readSong()).toBe('a')

  tab.stopListening()
})

test('a log out in one tab ends the music in the other tabs', async () => {
  const other = await openUsedTab('ayse')
  const tab = await openTab('ayse')

  answer.mockImplementation(() => new Response(null, { status: 204 }))
  await tab.logOut()

  await vi.waitFor(() => expect(other.readSong()).toBeUndefined())
  expect(saved.size).toBe(0)

  tab.stopListening()
  other.stopListening()
})
