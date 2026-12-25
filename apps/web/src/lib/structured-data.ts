import type { Schema } from './api/schema-type'
import { writePersonAddress, writePlaylistAddress, writeSongAddress } from './addresses'
import { writeFullAddress } from './site-address'
import { writeDuration } from './time'

type Fact = string | number | boolean | Facts | Facts[]

export type Facts = { [name: string]: Fact }

type Landing = {
  name: string
  description: string
}

function escapeSign(sign: string): string {
  return `\\u${sign.charCodeAt(0).toString(16).padStart(4, '0')}`
}

export function writeStructuredData(facts: Facts): string {
  return JSON.stringify({ '@context': 'https://schema.org', ...facts }).replace(
    /[<>&\u2028\u2029]/g,
    escapeSign,
  )
}

function describeMaker({ name, username }: Schema<'Maker'>, site: URL): Facts {
  return {
    '@type': 'Person',
    name,
    url: writeFullAddress(site, writePersonAddress(username)),
  }
}

function describeWords(description: string): Facts {
  return description === '' ? {} : { description }
}

export function describeLanding({ name, description }: Landing, site: URL): Facts {
  return {
    '@type': 'WebSite',
    name,
    description,
    url: site.href,
    isAccessibleForFree: true,
  }
}

export function describeSong(song: Schema<'SongDetails'>, genre: string, site: URL): Facts {
  return {
    '@type': 'MusicRecording',
    name: song.title,
    ...describeWords(song.description),
    url: writeFullAddress(site, writeSongAddress(song.id)),
    genre,
    duration: writeDuration(song.length_ms / 1000),
    creator: describeMaker(song.maker, site),
  }
}

export function describePlaylist(playlist: Schema<'PlaylistDetails'>, site: URL): Facts {
  return {
    '@type': 'MusicPlaylist',
    name: playlist.title,
    ...describeWords(playlist.description),
    url: writeFullAddress(site, writePlaylistAddress(playlist.id)),
    numTracks: playlist.song_count,
    creator: describeMaker(playlist.maker, site),
  }
}
