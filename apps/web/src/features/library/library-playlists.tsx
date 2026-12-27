import { QueueListIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import { LoadingCards } from '@/components/loading-cards'
import hidden from '@/components/hidden.module.css'
import { PlaylistTile } from '@/components/media/playlist-tile'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'

import { LibraryList } from './library-list'
import styles from './library-playlists.module.css'

export function LibraryPlaylists() {
  const text = useTranslations()
  const query = api.useInfiniteQuery('get', '/api/playlists', {}, pageByPage)

  return (
    <LibraryList
      query={query}
      loading={<LoadingCards />}
      empty={
        <EmptyState
          icon={<QueueListIcon aria-hidden="true" />}
          title={text('library.noPlaylists')}
          description={text('library.empty')}
        >
          <ButtonLink href="/explore">{text('pages.explore')}</ButtonLink>
        </EmptyState>
      }
      readNames={({ title, maker }) => ({ title, maker: maker.name })}
    >
      {(playlists) => (
        <>
          <h2 className={hidden.text}>{text('shared.ownPlaylists')}</h2>

          <ul className={styles.grid} aria-label={text('shared.ownPlaylists')}>
            {playlists.map((playlist) => (
              <li key={playlist.id}>
                <PlaylistTile playlist={playlist} />
              </li>
            ))}
          </ul>
        </>
      )}
    </LibraryList>
  )
}
