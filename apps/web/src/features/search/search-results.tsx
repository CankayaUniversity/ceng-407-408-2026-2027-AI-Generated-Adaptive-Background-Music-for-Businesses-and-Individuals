import { useTranslations } from 'next-intl'

import { PeopleCard, PlaylistsCard, SongsCard } from '@/components/discovery-cards'
import { EmptyState } from '@/components/empty-state'
import type { Schema } from '@/lib/api/schema-type'

import { chooseResults, hasResults, type ResultKind } from './result-kinds'

type SearchResultsProps = {
  results: Schema<'SearchResults'>
  words: string
  kind: ResultKind
}

export function SearchResults({ results, words, kind }: SearchResultsProps) {
  const text = useTranslations()
  const shown = chooseResults(results, kind)

  if (!hasResults(shown)) {
    return (
      <EmptyState
        look="quiet"
        title={text('shared.nothingFound', { words })}
        description={text(
          hasResults(results) ? 'search.nothingOfKind' : 'search.nothing.description',
        )}
      />
    )
  }

  return (
    <>
      <SongsCard title={text('shared.songs')} songs={shown.songs} />

      <PlaylistsCard title={text('library.playlists')} playlists={shown.playlists} />

      <PeopleCard title={text('shared.people')} people={shown.people} />
    </>
  )
}
