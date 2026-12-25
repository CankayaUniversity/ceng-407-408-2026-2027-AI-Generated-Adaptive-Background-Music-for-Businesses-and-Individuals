import { MusicalNoteIcon } from '@heroicons/react/24/outline'
import { PlayIcon } from '@heroicons/react/24/solid'
import { keepPreviousData } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'
import { SongList } from '@/components/song-list/song-list'
import { api } from '@/lib/api/browser'
import type { Mood } from '@/lib/mood'
import { usePlayer } from '@/lib/player/player'
import { useSettledValue } from '@/lib/use-settled-value'

import styles from './closest-songs.module.css'

export function ClosestSongs({ mood }: { mood: Mood }) {
  const text = useTranslations('mood.closest')
  const shared = useTranslations('shared')
  const play = usePlayer((player) => player.play)
  const query = useSettledValue(mood)

  const songs = api.useQuery(
    'get',
    '/api/songs/closest',
    { params: { query } },
    { placeholderData: keepPreviousData },
  )

  return (
    <Card title={text('title')} icon={<MusicalNoteIcon aria-hidden="true" />}>
      <QueryContent query={songs} loading={<LoadingRows />}>
        {(found) =>
          found.length === 0 ? (
            <p>{text('empty')}</p>
          ) : (
            <div className={styles.songs}>
              <Button onClick={() => play(found)}>
                <PlayIcon aria-hidden="true" />

                {shared('playAll')}
              </Button>

              <SongList songs={found} />
            </div>
          )
        }
      </QueryContent>
    </Card>
  )
}
