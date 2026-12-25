import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import { LoadingRows } from '@/components/loading-rows'
import { LongList } from '@/components/song-list/long-list'
import { SongRow } from '@/components/song-list/song-row'
import type { ListQuery } from '@/lib/api/pages'
import type { Schema } from '@/lib/api/schema-type'
import { usePlayer } from '@/lib/player/player'

import { LibraryList } from './library-list'

export function LikedSongs({ query }: { query: ListQuery<Schema<'SongCard'>> }) {
  const text = useTranslations()
  const play = usePlayer((player) => player.play)

  return (
    <LibraryList
      title={text('library.titles.liked')}
      query={query}
      loading={<LoadingRows />}
      empty={
        <EmptyState title={text('shared.noSongs')} description={text('library.likedEmpty')}>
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
