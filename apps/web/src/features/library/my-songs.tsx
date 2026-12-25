import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import { LoadingRows } from '@/components/loading-rows'
import type { ListQuery } from '@/lib/api/pages'
import type { Schema } from '@/lib/api/schema-type'

import { LibraryList } from './library-list'
import { OwnSongs } from './own-songs'

export function MySongs({ query }: { query: ListQuery<Schema<'SongStatus'>> }) {
  const text = useTranslations()

  return (
    <LibraryList
      title={text('library.titles.mine')}
      query={query}
      loading={<LoadingRows />}
      empty={
        <EmptyState title={text('shared.noSongs')} description={text('library.mineEmpty')}>
          <ButtonLink href="/create">{text('pages.create')}</ButtonLink>
        </EmptyState>
      }
      readNames={({ title }) => ({ title: title ?? text('library.newSong'), maker: '' })}
    >
      {(songs) => <OwnSongs listed={songs} />}
    </LibraryList>
  )
}
