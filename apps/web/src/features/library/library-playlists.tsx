import { useTranslations } from 'next-intl'

import { EmptyState } from '@/components/empty-state'
import { LoadingCards } from '@/components/loading-cards'
import { PlaylistCards } from '@/components/playlist-cards'
import type { ListQuery } from '@/lib/api/pages'
import type { Schema } from '@/lib/api/schema-type'

import { LibraryList } from './library-list'

export function LibraryPlaylists({ query }: { query: ListQuery<Schema<'PlaylistCard'>> }) {
  const text = useTranslations()

  return (
    <LibraryList
      title={text('shared.ownPlaylists')}
      query={query}
      loading={<LoadingCards />}
      empty={<EmptyState title={text('library.noPlaylists')} description={text('library.empty')} />}
      readNames={({ title, maker }) => ({ title, maker: maker.name })}
    >
      {(playlists) => <PlaylistCards playlists={playlists} />}
    </LibraryList>
  )
}
