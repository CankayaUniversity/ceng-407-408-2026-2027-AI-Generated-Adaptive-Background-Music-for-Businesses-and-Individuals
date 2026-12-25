import type { Schema } from '@/lib/api/schema-type'

export type Entry = Schema<'PlaylistEntry'>

type Playlist = Schema<'PlaylistDetails'>

export type PlacedEntry = {
  entry: Entry
  place: number
}

const songsOnCover = 4

export function listSongs(entries: readonly Entry[]): Schema<'SongCard'>[] {
  return entries.flatMap(({ song }) => song ?? [])
}

export function moveEntry(entries: readonly Entry[], songId: string, place: number): Entry[] {
  const moved = entries.filter((entry) => entry.song_id === songId)
  const others = entries.filter((entry) => entry.song_id !== songId)

  return others.toSpliced(place, 0, ...moved)
}

export function removeEntries(entries: readonly Entry[], songIds: ReadonlySet<string>): Entry[] {
  return entries.filter((entry) => !songIds.has(entry.song_id))
}

export function findPlaces(entries: readonly Entry[], songIds: ReadonlySet<string>): PlacedEntry[] {
  return entries
    .map((entry, place) => ({ entry, place }))
    .filter(({ entry }) => songIds.has(entry.song_id))
}

export function putBackEntries(
  entries: readonly Entry[],
  removed: readonly PlacedEntry[],
): Entry[] {
  const present = new Set(entries.map((entry) => entry.song_id))
  const missing = removed.filter(({ entry }) => !present.has(entry.song_id))

  return missing.reduce((list, { entry, place }) => list.toSpliced(place, 0, entry), [...entries])
}

export function withEntries(playlist: Playlist, entries: Entry[]): Playlist {
  const songs = listSongs(entries)

  return {
    ...playlist,
    entries,
    song_count: songs.length,
    length_ms: songs.reduce((sum, song) => sum + song.length_ms, 0),
    covers: songs.slice(0, songsOnCover),
  }
}
