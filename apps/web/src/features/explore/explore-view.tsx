'use client'

import { keepPreviousData } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'

import { PeopleCard, PlaylistsCard, SongsCard } from '@/components/discovery-cards'
import { EmptyState } from '@/components/empty-state'
import { FilterChips } from '@/components/filter-chips'
import { LoadingCard } from '@/components/loading-card'
import { QueryContent } from '@/components/query-content'
import { SoftChange } from '@/components/soft-change'
import { Stack } from '@/components/stack'
import { api } from '@/lib/api/browser'
import { genres, useGenreChoices } from '@/lib/choices'
import { useAddressChoice } from '@/lib/use-address-choice'
import { useShownName } from '@/lib/use-shown-name'

const choices = ['all', ...genres] as const

export function ExploreView() {
  const text = useTranslations()
  const genreChoices = useGenreChoices()
  const [genre, setGenre] = useAddressChoice('genre', choices, 'all')

  const explore = api.useQuery(
    'get',
    '/api/explore',
    { params: { query: genre === 'all' ? {} : { genre } } },
    { placeholderData: keepPreviousData },
  )

  const shownGenre = useShownName(genre, explore.isPlaceholderData)

  return (
    <Stack>
      <FilterChips
        label={text('explore.genre')}
        choices={[{ value: 'all' as const, label: text('shared.all') }, ...genreChoices]}
        value={genre}
        onChange={setGenre}
      />

      <QueryContent query={explore} loading={<LoadingCard count={8} />}>
        {({ songs, playlists, people }) => (
          <Stack isWaiting={explore.isPlaceholderData}>
            <SoftChange name={shownGenre}>
              <Stack>
                {songs.length === 0 && (
                  <EmptyState
                    look="quiet"
                    title={text('explore.popular')}
                    description={text(genre === 'all' ? 'explore.empty' : 'explore.genreEmpty')}
                  />
                )}

                <SongsCard title={text('explore.popular')} songs={songs} />

                <PlaylistsCard title={text('library.playlists')} playlists={playlists} />

                <PeopleCard title={text('shared.people')} people={people} />
              </Stack>
            </SoftChange>
          </Stack>
        )}
      </QueryContent>
    </Stack>
  )
}
