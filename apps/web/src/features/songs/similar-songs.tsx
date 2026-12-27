'use client'

import { useFormatter, useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'
import { SongList } from '@/components/song-list/song-list'
import { api } from '@/lib/api/browser'

import styles from './similar-songs.module.css'

export function SimilarSongs({ songId }: { songId: string }) {
  const format = useFormatter()
  const text = useTranslations('song')

  const query = api.useQuery('get', '/api/songs/{song_id}/similar', {
    params: { path: { song_id: songId } },
  })

  return (
    <Card plain title={text('similar')}>
      <QueryContent query={query} loading={<LoadingRows />}>
        {(songs) =>
          songs.length > 0 ? (
            <SongList
              songs={songs}
              renderInfo={(song) => (
                <span className={styles.info}>
                  <span>{text('plays', { count: song.play_count })}</span>

                  <time dateTime={song.made_at}>
                    {format.dateTime(new Date(song.made_at), { dateStyle: 'medium' })}
                  </time>
                </span>
              )}
            />
          ) : (
            <p>{text('noSimilar')}</p>
          )
        }
      </QueryContent>
    </Card>
  )
}
