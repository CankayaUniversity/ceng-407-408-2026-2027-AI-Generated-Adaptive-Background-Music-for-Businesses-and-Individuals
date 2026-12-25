'use client'

import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'
import { SongList } from '@/components/song-list/song-list'
import { api } from '@/lib/api/browser'

export function SimilarSongs({ songId }: { songId: string }) {
  const text = useTranslations('song')

  const query = api.useQuery('get', '/api/songs/{song_id}/similar', {
    params: { path: { song_id: songId } },
  })

  return (
    <Card title={text('similar')}>
      <QueryContent query={query} loading={<LoadingRows />}>
        {(songs) => (songs.length > 0 ? <SongList songs={songs} /> : <p>{text('noSimilar')}</p>)}
      </QueryContent>
    </Card>
  )
}
