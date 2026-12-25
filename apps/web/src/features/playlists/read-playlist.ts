import { cache } from 'react'

import { readPageData } from '@/lib/api/read-data'
import { serverApi } from '@/lib/api/server'

export const readPlaylist = cache((id: string) =>
  readPageData(
    serverApi.GET('/api/playlists/{playlist_id}', { params: { path: { playlist_id: id } } }),
  ),
)
