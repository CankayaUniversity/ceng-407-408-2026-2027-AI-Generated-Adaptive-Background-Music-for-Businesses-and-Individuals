import type { Schema } from '@/lib/api/schema-type'

import { Card } from './card'
import { PeopleList } from './people-list'
import { PlaylistCards } from './playlist-cards'
import { SongList } from './song-list/song-list'

type SongsCardProps = {
  title: string
  songs: Schema<'SongCard'>[]
}

export function SongsCard({ title, songs }: SongsCardProps) {
  return (
    songs.length > 0 && (
      <Card title={title}>
        <SongList songs={songs} />
      </Card>
    )
  )
}

type PlaylistsCardProps = {
  title: string
  playlists: Schema<'PlaylistCard'>[]
}

export function PlaylistsCard({ title, playlists }: PlaylistsCardProps) {
  return (
    playlists.length > 0 && (
      <Card title={title}>
        <PlaylistCards playlists={playlists} />
      </Card>
    )
  )
}

type PeopleCardProps = {
  title: string
  people: Schema<'PersonCard'>[]
}

export function PeopleCard({ title, people }: PeopleCardProps) {
  return (
    people.length > 0 && (
      <Card title={title}>
        <PeopleList label={title} people={people} />
      </Card>
    )
  )
}
