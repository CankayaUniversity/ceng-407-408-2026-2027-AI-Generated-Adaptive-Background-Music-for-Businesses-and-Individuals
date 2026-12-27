'use client'

import { useTranslations } from 'next-intl'

import { writeSongAddress } from '@/lib/addresses'
import type { Song } from '@/lib/player/song'

import { Cover } from '../cover'
import { usePlaySong } from '../use-play-song'

import { MediaTile } from './media-tile'
import { PlayCircle } from './play-circle'

type SongTileProps = {
  song: Song
  details?: string
  onPlay: () => void
}

export function SongTile({ song, details = song.maker.name, onPlay }: SongTileProps) {
  const text = useTranslations('player')
  const { isCurrent, isPlaying, playOrPause } = usePlaySong(song, onPlay)

  return (
    <MediaTile
      href={writeSongAddress(song.id)}
      title={song.title}
      details={details}
      covers={[song]}
      picture={<Cover song={song} look="tile" isLive={isPlaying} />}
      isCurrent={isCurrent}
    >
      <PlayCircle
        label={`${text(isPlaying ? 'pause' : 'play')}: ${song.title}`}
        isPlaying={isPlaying}
        onClick={playOrPause}
      />
    </MediaTile>
  )
}
