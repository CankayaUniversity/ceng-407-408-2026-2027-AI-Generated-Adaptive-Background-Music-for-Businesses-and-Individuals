import type { Song } from '../../../src/lib/player/song'

export function createSong(id: string, change: Partial<Song> = {}): Song {
  return {
    id,
    title: `Song ${id}`,
    maker: { username: 'kahve', name: 'Kahve', picture: null },
    genre: 'jazz',
    length_ms: 120_000,
    visibility: 'public',
    valence: 0.2,
    energy: 0.1,
    texture: -0.3,
    is_mine: false,
    is_liked: false,
    ...change,
  }
}

export function createSongs(ids: string): Song[] {
  return [...ids].map((id) => createSong(id))
}
