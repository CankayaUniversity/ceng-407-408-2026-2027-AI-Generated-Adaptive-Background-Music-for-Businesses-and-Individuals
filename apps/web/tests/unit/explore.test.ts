import { expect, test } from 'vitest'

import { selectResults, type Order } from '../../src/features/explore/selection'
import type { Schema } from '../../src/lib/api/schema-type'
import { texts } from '../../src/locales/languages'

const maker = { name: 'Işıl', username: 'sahil', picture: null }
const common = { maker, is_mine: false, length_ms: 90000, visibility: 'public' } as const

const selection: Schema<'Explore'> = {
  songs: [
    {
      ...common,
      id: '1',
      title: 'Gün Işığı',
      genre: 'jazz',
      is_liked: false,
      energy: 0,
      texture: 0,
      valence: 0,
    },
  ],
  playlists: ['Öğle', 'Oyun 10', 'Oyun 2'].map((title) => ({
    ...common,
    id: title,
    title,
    covers: [],
    is_saved: false,
    song_count: 1,
  })),
  people: [{ ...maker, is_followed: false, is_me: false, venue_type: 'cafe' }],
}

function show(words: string, order: Order = 'ranked', locale: 'tr' | 'en' = 'tr') {
  return selectResults(selection, words, order, locale, {
    genre: (genre) => texts[locale].genres[genre],
    venue: (venue) => texts[locale].venueTypes[venue],
  })
}

test('names and handles match across the selection', () => {
  expect(show('  ISIL  ')).toEqual(selection)
  expect(show('@sahil')).toEqual(selection)
  expect(show('gun isigi caz').songs).toEqual(selection.songs)
  expect(show('jazz').songs).toEqual([])
  expect(show('jazz', 'ranked', 'en').songs).toEqual(selection.songs)
  expect(show('kafe').people).toEqual(selection.people)
  expect(show('unknown')).toEqual({ songs: [], playlists: [], people: [] })
})

test('each locale orders titles naturally and keeps the original ranking', () => {
  const titles = (order: Order, locale: 'tr' | 'en' = 'tr') =>
    show('', order, locale).playlists.map(({ title }) => title)

  expect(titles('ascending')).toEqual(['Oyun 2', 'Oyun 10', 'Öğle'])
  expect(titles('descending')).toEqual(['Öğle', 'Oyun 10', 'Oyun 2'])
  expect(titles('ascending', 'en')).toEqual(['Öğle', 'Oyun 2', 'Oyun 10'])
  expect(titles('ranked')).toEqual(['Öğle', 'Oyun 10', 'Oyun 2'])
})
