'use client'

import type { Schema } from '@/lib/api/schema-type'
import { usePlayer } from '@/lib/player/player'

import { PersonTile } from './media/person-tile'
import { PlaylistTile } from './media/playlist-tile'
import { Shelf } from './media/shelf'
import { SongTile } from './media/song-tile'

type SongsCardProps = {
  title: string
  songs: Schema<'SongCard'>[]
}

export function SongsCard({ title, songs }: SongsCardProps) {
  const play = usePlayer((state) => state.play)

  return (
    <Shelf title={title} items={songs} findKey={(song) => song.id}>
      {(song, place) => <SongTile song={song} onPlay={() => play(songs, place)} />}
    </Shelf>
  )
}

type PlaylistsCardProps = {
  title: string
  playlists: Schema<'PlaylistCard'>[]
}

export function PlaylistsCard({ title, playlists }: PlaylistsCardProps) {
  return (
    <Shelf title={title} items={playlists} findKey={(playlist) => playlist.id}>
      {(playlist) => <PlaylistTile playlist={playlist} />}
    </Shelf>
  )
}

type PeopleCardProps = {
  title: string
  people: Schema<'PersonCard'>[]
}

export function PeopleCard({ title, people }: PeopleCardProps) {
  return (
    <Shelf title={title} items={people} findKey={(person) => person.username}>
      {(person) => <PersonTile person={person} />}
    </Shelf>
  )
}
