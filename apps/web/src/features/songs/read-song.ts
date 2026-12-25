import { cache } from 'react'

import { readPageData } from '@/lib/api/read-data'
import { serverApi } from '@/lib/api/server'

export const readSong = cache((id: string) =>
  readPageData(serverApi.GET('/api/songs/{song_id}', { params: { path: { song_id: id } } })),
)
