import { expect, test } from 'vitest'

import {
  findPlaces,
  moveEntry,
  putBackEntries,
  removeEntries,
  withEntries,
  type Entry,
} from '../../src/features/playlists/entries'
import type { Schema } from '../../src/lib/api/schema-type'

const maker = { username: 'kule', name: 'Kule Kahve', picture: null }

function createEntry(id: string): Entry {
  return {
    song_id: id,
    song: {
      id,
      title: id,
      maker,
      genre: 'jazz',
      length_ms: 60_000,
      visibility: 'public',
      valence: 0,
      energy: 0,
      texture: 0,
      is_mine: false,
      is_liked: false,
    },
  }
}

const entries = ['a', 'b', 'c', 'd', 'e'].map(createEntry)

function listIds(list: Entry[]): string {
  return list.map((entry) => entry.song_id).join('')
}

test.each([
  ['a', 2, 'bcade'],
  ['e', 0, 'eabcd'],
  ['c', 2, 'abcde'],
  ['unknown', 1, 'abcde'],
])('song %s moves to place %i', (id, place, order) => {
  expect(listIds(moveEntry(entries, id, place))).toBe(order)
})

test('removed songs return to their former places', () => {
  const chosen = new Set(['b', 'd'])
  const removed = findPlaces(entries, chosen)
  const others = removeEntries(entries, chosen)

  expect(listIds(others)).toBe('ace')
  expect(listIds(putBackEntries(others, removed))).toBe('abcde')
})

test('a song never returns twice', () => {
  const removed = findPlaces(entries, new Set(['b']))

  expect(listIds(putBackEntries(entries, removed))).toBe('abcde')
})

test('the numbers and the cover of a playlist leave out hidden songs', () => {
  const playlist: Schema<'PlaylistDetails'> = {
    id: 'p',
    title: 'Quiet mornings',
    description: '',
    maker,
    visibility: 'private',
    song_count: 0,
    length_ms: 0,
    covers: [],
    is_mine: true,
    is_saved: false,
    first_maker: null,
    entries: [],
  }

  const changed = withEntries(playlist, [{ song_id: 'hidden', song: null }, ...entries])

  expect(changed).toMatchObject({ song_count: 5, length_ms: 300_000 })
  expect(changed.entries).toHaveLength(6)
  expect(changed.covers).toHaveLength(4)
})
