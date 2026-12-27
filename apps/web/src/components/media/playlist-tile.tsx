'use client'

import { useTranslations } from 'next-intl'

import { writePlaylistAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

import { PlaylistCover } from '../playlist-cover'
import { usePlayPlaylist } from '../use-play-playlist'

import { MediaTile } from './media-tile'
import { PlayCircle } from './play-circle'

type PlaylistTileProps = {
  playlist: Schema<'PlaylistCard'>
  details?: string
}

export function PlaylistTile({ playlist, details }: PlaylistTileProps) {
  const text = useTranslations()
  const { isCurrent, isPlaying, isWaiting, playOrPause } = usePlayPlaylist(playlist)
  const songCount = text('shared.songCount', { count: playlist.song_count })

  return (
    <MediaTile
      href={writePlaylistAddress(playlist.id)}
      title={playlist.title}
      details={details ?? `${playlist.maker.name} · ${songCount}`}
      covers={playlist.covers}
      picture={<PlaylistCover songs={playlist.covers} isLive={isPlaying} />}
      isCurrent={isCurrent}
    >
      {playlist.song_count > 0 && (
        <PlayCircle
          label={`${text(isPlaying ? 'player.pause' : 'player.play')}: ${playlist.title}`}
          isPlaying={isPlaying}
          isDisabled={isWaiting}
          onClick={playOrPause}
        />
      )}
    </MediaTile>
  )
}
