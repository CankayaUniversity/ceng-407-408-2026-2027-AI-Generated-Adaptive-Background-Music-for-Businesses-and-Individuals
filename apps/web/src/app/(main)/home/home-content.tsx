'use client'

import { LoadingCards } from '@/components/loading-cards'
import { QueryContent } from '@/components/query-content'
import { Stack } from '@/components/stack'
import { MoodOverview } from '@/features/moods/mood-overview'
import { api } from '@/lib/api/browser'

import { FirstSteps } from './first-steps'
import { Invitations } from './invitations'
import { SongCards } from './song-cards'

export function HomeContent() {
  const home = api.useQuery('get', '/api/home')

  return (
    <QueryContent query={home} loading={<LoadingCards count={6} />}>
      {(lists) => {
        const { last_mood: mood, your_songs: ownSongs, recently_played: plays } = lists
        const isNew = !mood && ownSongs.length === 0 && plays.length === 0

        return (
          <Stack>
            <SongCards lists={lists} />

            {isNew ? (
              <FirstSteps />
            ) : (
              <Invitations hasMood={mood !== null} hasSongs={ownSongs.length > 0} />
            )}

            {mood && <MoodOverview latest={mood} />}
          </Stack>
        )
      }}
    </QueryContent>
  )
}
