import type { ReactNode } from 'react'

import { ListCard } from '@/components/list-card'
import { SongList } from '@/components/song-list/song-list'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'

type ProfileSongsProps = {
  username: string
  empty: ReactNode
}

export function ProfileSongs({ username, empty }: ProfileSongsProps) {
  const songs = api.useInfiniteQuery(
    'get',
    '/api/users/{username}/songs',
    { params: { path: { username } } },
    pageByPage,
  )

  return (
    <ListCard query={songs} empty={empty}>
      {(items) => <SongList songs={items} />}
    </ListCard>
  )
}
