import { MusicalNoteIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import { LoadingRows } from '@/components/loading-rows'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'

import { LibraryList } from './library-list'
import { OwnSongs } from './own-songs'

export function MySongs() {
  const text = useTranslations()
  const query = api.useInfiniteQuery('get', '/api/songs', {}, pageByPage)

  return (
    <LibraryList
      query={query}
      loading={<LoadingRows />}
      empty={
        <EmptyState
          icon={<MusicalNoteIcon aria-hidden="true" />}
          title={text('shared.noSongs')}
          description={text('home.noSongsDescription')}
        >
          <ButtonLink href="/create">{text('pages.create')}</ButtonLink>
        </EmptyState>
      }
      readNames={({ title }) => ({ title: title ?? text('library.newSong'), maker: '' })}
    >
      {(songs) => <OwnSongs listed={songs} />}
    </LibraryList>
  )
}
