import { useLocale, useTranslations } from 'next-intl'

import { PeopleCard, PlaylistsCard, SongsCard } from '@/components/discovery-cards'
import { EmptyState } from '@/components/empty-state'
import { Stack } from '@/components/stack'
import type { Schema } from '@/lib/api/schema-type'

import { selectResults, type Genre, type Order } from './selection'

type ExploreResultsProps = {
  selection: Schema<'Explore'>
  words: string
  genre: Genre
  order: Order
}

export function ExploreResults({ selection, words, genre, order }: ExploreResultsProps) {
  const text = useTranslations()
  const locale = useLocale()

  const { songs, playlists, people } = selectResults(selection, words, order, locale, {
    genre: (value) => text(`genres.${value}`),
    venue: (value) => text(`venueTypes.${value}`),
  })

  if (words && !songs.length && !playlists.length && !people.length) {
    return (
      <div role="status" style={{ overflowWrap: 'anywhere' }}>
        <EmptyState
          look="quiet"
          title={text('shared.nothingFound', { words })}
          description={text('explore.noMatch')}
        />
      </div>
    )
  }

  return (
    <Stack>
      {!words && !songs.length && (
        <EmptyState
          look="quiet"
          title={text('explore.popular')}
          description={text(genre === 'all' ? 'explore.empty' : 'explore.genreEmpty')}
        />
      )}

      <SongsCard title={text('explore.popular')} songs={songs} />

      <PlaylistsCard title={text('explore.playlists')} playlists={playlists} />

      <PeopleCard title={text('explore.people')} people={people} />
    </Stack>
  )
}
