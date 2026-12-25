import type { Route } from 'next'

import { writePersonAddress, writePlaylistAddress, writeSongAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

export type SongOrPlaylist =
  | { kind: 'song'; song: Schema<'SongCard'> }
  | { kind: 'playlist'; playlist: Schema<'PlaylistCard'> }

export type Thing = SongOrPlaylist | { kind: 'person'; person: Schema<'Maker'> }

export function readName(thing: Thing): string {
  switch (thing.kind) {
    case 'song':
      return thing.song.title
    case 'playlist':
      return thing.playlist.title
    case 'person':
      return thing.person.name
  }
}

export function writeAddressOf(thing: Thing): Route {
  switch (thing.kind) {
    case 'song':
      return writeSongAddress(thing.song.id)
    case 'playlist':
      return writePlaylistAddress(thing.playlist.id)
    case 'person':
      return writePersonAddress(thing.person.username)
  }
}

export function readVisibility(thing: SongOrPlaylist): Schema<'Visibility'> {
  return thing.kind === 'song' ? thing.song.visibility : thing.playlist.visibility
}

export function isPrivate(thing: Thing): thing is SongOrPlaylist {
  return thing.kind !== 'person' && readVisibility(thing) === 'private'
}
