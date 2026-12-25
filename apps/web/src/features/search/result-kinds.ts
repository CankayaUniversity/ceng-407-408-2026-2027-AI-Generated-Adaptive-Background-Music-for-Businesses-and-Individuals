import type { Schema } from '@/lib/api/schema-type'

type Results = Schema<'SearchResults'>

export const resultKinds = ['all', 'songs', 'playlists', 'people'] as const

export type ResultKind = (typeof resultKinds)[number]

export function chooseResults(results: Results, kind: ResultKind): Results {
  const nothing: Results = { songs: [], playlists: [], people: [] }

  switch (kind) {
    case 'all':
      return results
    case 'songs':
      return { ...nothing, songs: results.songs }
    case 'playlists':
      return { ...nothing, playlists: results.playlists }
    case 'people':
      return { ...nothing, people: results.people }
  }
}

export function hasResults({ songs, playlists, people }: Results): boolean {
  return songs.length + playlists.length + people.length > 0
}
