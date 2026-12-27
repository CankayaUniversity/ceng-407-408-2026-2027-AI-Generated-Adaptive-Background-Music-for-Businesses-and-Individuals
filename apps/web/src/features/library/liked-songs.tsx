import { HeartIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import { LoadingRows } from '@/components/loading-rows'
import { LongList } from '@/components/song-list/long-list'
import { SongRow } from '@/components/song-list/song-row'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'
import { usePlayer } from '@/lib/player/player'

import { LibraryList } from './library-list'

export function LikedSongs() {
  const text = useTranslations()
  const play = usePlayer((player) => player.play)
  const query = api.useInfiniteQuery('get', '/api/songs/liked', {}, pageByPage)

  return (
    <LibraryList
      query={query}
      loading={<LoadingRows />}
      empty={
        <EmptyState
          icon={<HeartIcon aria-hidden="true" />}
          title={text('shared.noSongs')}
          description={text('library.likedEmpty')}
        >
          <ButtonLink href="/explore">{text('pages.explore')}</ButtonLink>
        </EmptyState>
      }
      readNames={({ title, maker }) => ({ title, maker: maker.name })}
    >
      {(songs) => (
        <LongList label={text('library.titles.liked')} items={songs} findKey={({ id }) => id}>
          {(song, place) => <SongRow song={song} onPlay={() => play(songs, place)} />}
        </LongList>
      )}
    </LibraryList>
  )
}
