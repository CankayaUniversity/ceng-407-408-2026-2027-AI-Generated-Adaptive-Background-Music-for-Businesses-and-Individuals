import type { ReactNode } from 'react'

import { ListCard } from '@/components/list-card'
import { PlaylistCards } from '@/components/playlist-cards'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'

type ProfilePlaylistsProps = {
  username: string
  empty: ReactNode
}

export function ProfilePlaylists({ username, empty }: ProfilePlaylistsProps) {
  const playlists = api.useInfiniteQuery(
    'get',
    '/api/users/{username}/playlists',
    { params: { path: { username } } },
    pageByPage,
  )

  return (
    <ListCard query={playlists} empty={empty}>
      {(items) => <PlaylistCards playlists={items} />}
    </ListCard>
  )
}
