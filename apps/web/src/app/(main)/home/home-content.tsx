'use client'

import { LoadingCard } from '@/components/loading-card'
import { QueryContent } from '@/components/query-content'
import { Stack } from '@/components/stack'
import { TwoColumns } from '@/components/two-columns'
import { MoodOverview } from '@/features/moods/mood-overview'
import { api } from '@/lib/api/browser'

import { FirstSteps } from './first-steps'
import { Invitations } from './invitations'
import { SongCards } from './song-cards'

const loading = (
  <TwoColumns heights="equal">
    <LoadingCard />

    <LoadingCard />

    <LoadingCard />

    <LoadingCard />
  </TwoColumns>
)

export function HomeContent() {
  const home = api.useQuery('get', '/api/home')

  return (
    <QueryContent query={home} loading={loading}>
      {(lists) => {
        const { last_mood: mood, your_songs: ownSongs, recently_played: plays } = lists
        const isNew = !mood && ownSongs.length === 0 && plays.length === 0

        return (
          <Stack>
            {mood && <MoodOverview latest={mood} />}

            {isNew ? (
              <FirstSteps />
            ) : (
              <Invitations hasMood={mood !== null} hasSongs={ownSongs.length > 0} />
            )}

            <SongCards lists={lists} />
          </Stack>
        )
      }}
    </QueryContent>
  )
}
