import { expect, test } from 'vitest'

import type { Schema } from '../../src/lib/api/schema-type'
import {
  describeLanding,
  describePlaylist,
  describeSong,
  writeStructuredData,
} from '../../src/lib/structured-data'

const site = new URL('https://muzik.example')

const maker = { name: 'Kule Kahve', username: 'kule', picture: null }

const song: Schema<'SongDetails'> = {
  id: '00000000-0000-4000-8000-000000000001',
  title: 'First light',
  description: 'Soft piano.',
  maker,
  genre: 'jazz',
  length_ms: 123_900,
  visibility: 'public',
  valence: 0,
  energy: 0,
  texture: 0,
  tempo: 92,
  tags: [],
  instrumental: true,
  play_count: 3,
  like_count: 1,
  is_liked: false,
  is_mine: false,
  made_at: '2026-12-25T10:00:00Z',
}

const playlist: Schema<'PlaylistDetails'> = {
  id: '00000000-0000-4000-8000-000000000002',
  title: 'Mornings',
  description: '',
  maker,
  first_maker: null,
  covers: [],
  entries: [],
  song_count: 5,
  length_ms: 600_000,
  visibility: 'public',
  is_mine: false,
  is_saved: false,
}

const person = {
  '@type': 'Person',
  name: 'Kule Kahve',
  url: 'https://muzik.example/profile/kule',
}

test('a song has the facts of its page', () => {
  expect(describeSong(song, 'Jazz', site)).toEqual({
    '@type': 'MusicRecording',
    name: 'First light',
    description: 'Soft piano.',
    url: 'https://muzik.example/song/00000000-0000-4000-8000-000000000001',
    genre: 'Jazz',
    duration: 'PT2M3S',
    creator: person,
  })
})

test('a playlist without a description does not name one', () => {
  expect(describePlaylist(playlist, site)).toEqual({
    '@type': 'MusicPlaylist',
    name: 'Mornings',
    url: 'https://muzik.example/playlist/00000000-0000-4000-8000-000000000002',
    numTracks: 5,
    creator: person,
  })
})

test('the start page names the site', () => {
  expect(describeLanding({ name: 'Zonedio', description: 'Music' }, site)).toMatchObject({
    name: 'Zonedio',
    url: 'https://muzik.example/',
  })
})

test.each([
  '</script><script>alert(1)</script>',
  '<!--<script>',
  ']]>&lt;/script&gt;',
  'line\u2028break\u2029"\\',
])('the title %j cannot leave the script', (title) => {
  const words = writeStructuredData(describeSong({ ...song, title }, 'Jazz', site))

  expect(words).not.toMatch(/[<>&\u2028\u2029]/)
  expect(JSON.parse(words)).toMatchObject({ name: title })
})
