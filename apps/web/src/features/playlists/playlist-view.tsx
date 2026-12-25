'use client'

import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import type { Schema } from '@/lib/api/schema-type'
import { useMe } from '@/lib/session/session-provider'

import { PlaylistActions } from './playlist-actions'
import { PlaylistHeader } from './playlist-header'
import { PlaylistSongs } from './playlist-songs'
import { usePlaylist } from './use-playlist'

export function PlaylistView({ first }: { first: Schema<'PlaylistDetails'> }) {
  const text = useTranslations()
  const isVisitor = useMe() === null
  const { playlist, changePlaylist } = usePlaylist(first)

  return (
    <>
      <PlaylistHeader playlist={playlist}>
        <PlaylistActions playlist={playlist} onChange={changePlaylist} />
      </PlaylistHeader>

      {playlist.entries.length > 0 ? (
        <PlaylistSongs playlist={playlist} onChange={changePlaylist} />
      ) : (
        <EmptyState
          title={text('shared.noSongs')}
          description={text(playlist.is_mine ? 'playlist.emptyMine' : 'playlist.emptyOther')}
        >
          {!isVisitor && <ButtonLink href="/explore">{text('pages.explore')}</ButtonLink>}
        </EmptyState>
      )}
    </>
  )
}
