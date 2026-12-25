import { browserApi } from '@/lib/api/browser'
import { readData } from '@/lib/api/read-data'
import type { Schema } from '@/lib/api/schema-type'

import {
  moveEntry,
  putBackEntries,
  removeEntries,
  withEntries,
  type Entry,
  type PlacedEntry,
} from './entries'
import type { PlaylistTexts } from './playlist-form'

type Playlist = Schema<'PlaylistDetails'>

export type PlaylistChange = {
  show: (playlist: Playlist) => Playlist
  save: (playlist: Playlist) => Promise<Playlist>
  onEnd?: (isSaved: boolean) => void
}

function findPlaylist({ id }: Playlist) {
  return { path: { playlist_id: id } }
}

function changeEntries(change: (entries: readonly Entry[]) => Entry[]): PlaylistChange {
  return {
    show: (playlist) => withEntries(playlist, change(playlist.entries)),

    save: (playlist) =>
      readData(
        browserApi.PUT('/api/playlists/{playlist_id}/songs', {
          params: findPlaylist(playlist),
          body: { song_ids: change(playlist.entries).map((entry) => entry.song_id) },
        }),
      ),
  }
}

export function moveSong(songId: string, place: number): PlaylistChange {
  return changeEntries((entries) => moveEntry(entries, songId, place))
}

export function removeSongs(songIds: ReadonlySet<string>): PlaylistChange {
  return changeEntries((entries) => removeEntries(entries, songIds))
}

export function putBackSongs(removed: readonly PlacedEntry[]): PlaylistChange {
  return changeEntries((entries) => putBackEntries(entries, removed))
}

export function changeTexts(texts: PlaylistTexts): PlaylistChange {
  return {
    show: (playlist) => ({ ...playlist, ...texts }),

    save: (playlist) =>
      readData(
        browserApi.PATCH('/api/playlists/{playlist_id}', {
          params: findPlaylist(playlist),
          body: texts,
        }),
      ),
  }
}

export function keepInLibrary(isSaved: boolean): PlaylistChange {
  const show = (playlist: Playlist) => ({ ...playlist, is_saved: isSaved })

  return {
    show,

    save: async (playlist) => {
      const request = { params: findPlaylist(playlist) }

      if (isSaved) {
        await browserApi.PUT('/api/playlists/{playlist_id}/save', request)
      } else {
        await browserApi.DELETE('/api/playlists/{playlist_id}/save', request)
      }

      return show(playlist)
    },
  }
}
