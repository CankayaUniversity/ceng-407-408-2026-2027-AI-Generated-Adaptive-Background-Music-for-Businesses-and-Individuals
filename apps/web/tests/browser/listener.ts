import type { Page, Route } from '@playwright/test'

import { test as base } from './english'

const rate = 8000
const songSeconds = 40

const titles = ['First light', 'Lunch hour', 'Late evening', 'Rainy window', 'Closing time']

const songs = titles.map((title, place) => ({
  id: `00000000-0000-4000-8000-00000000000${place}`,
  title,
  maker: { username: 'kule', name: 'Kule Kahve', picture: null },
  genre: 'jazz',
  length_ms: songSeconds * 1000,
  visibility: 'public',
  valence: 0.5 - place * 0.3,
  energy: -0.6 + place * 0.3,
  texture: -0.4,
  is_mine: false,
  is_liked: false,
}))

const entries = songs.map((song, place) => ({ key: place + 1, song }))

const savedPlayer = {
  queue: {
    list: entries,
    past: [],
    current: entries[0],
    upcoming: entries.slice(1),
    nextRound: [],
    nextKey: entries.length + 1,
  },
  position: 0,
  volume: 0.7,
  isMuted: false,
  isShuffled: false,
  repeat: 'off',
}

function createTone(): Buffer {
  const size = rate * songSeconds
  const sound = Buffer.alloc(44 + size, 128)

  sound.write('RIFF', 0)
  sound.writeUInt32LE(36 + size, 4)
  sound.write('WAVEfmt ', 8)
  sound.writeUInt32LE(16, 16)
  sound.writeUInt16LE(1, 20)
  sound.writeUInt16LE(1, 22)
  sound.writeUInt32LE(rate, 24)
  sound.writeUInt32LE(rate, 28)
  sound.writeUInt16LE(1, 32)
  sound.writeUInt16LE(8, 34)
  sound.write('data', 36)
  sound.writeUInt32LE(size, 40)

  return sound
}

const tone = createTone()

function sendTone(route: Route) {
  const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '')
  const first = Number(range?.[1] ?? 0)
  const last = Number(range?.[2] ?? '') || tone.length - 1

  return route.fulfill({
    status: 206,
    contentType: 'audio/wav',
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${first}-${last}/${tone.length}`,
    },
    body: tone.subarray(first, last + 1),
  })
}

export async function answerForSongs(page: Page) {
  await page.route('**/api/songs/*/audio', sendTone)
  await page.route('**/api/songs/*/like', (route) => route.fulfill({ status: 204 }))
}

export const test = base.extend({
  page: async ({ page }, runTest) => {
    await answerForSongs(page)

    await page.addInitScript((text) => {
      if (window.localStorage.getItem('player of a visitor') === null) {
        window.localStorage.setItem('player of a visitor', text)
      }
    }, JSON.stringify(savedPlayer))

    await page.goto('/help')

    await runTest(page)
  },
})
