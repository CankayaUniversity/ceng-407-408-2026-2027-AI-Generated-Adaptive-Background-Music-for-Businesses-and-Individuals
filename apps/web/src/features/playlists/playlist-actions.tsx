import { ShareIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { IconButton } from '@/components/icon-button'
import { PlayCircle } from '@/components/media/play-circle'
import { ShuffleIcon } from '@/components/shuffle-icon'
import { usePlayPlaylist } from '@/components/use-play-playlist'
import { openWindow } from '@/components/windows/window-store'
import type { Schema } from '@/lib/api/schema-type'
import { complaintAddress } from '@/lib/legal-links'
import { usePlayer } from '@/lib/player/player'
import { useMe } from '@/lib/session/session-provider'

import { EditPlaylist } from './edit-playlist'
import { listSongs } from './entries'
import { KeepButton } from './keep-button'
import type { PlaylistChange } from './playlist-change'
import { PlaylistMenu } from './playlist-menu'

type PlaylistActionsProps = {
  playlist: Schema<'PlaylistDetails'>
  onChange: (change: PlaylistChange) => void
}

export function PlaylistActions({ playlist, onChange }: PlaylistActionsProps) {
  const text = useTranslations()
  const isVisitor = useMe() === null
  const play = usePlayer((player) => player.play)
  const setShuffle = usePlayer((player) => player.setShuffle)
  const { source, isCurrent, isPlaying, playOrPause } = usePlayPlaylist(playlist)
  const songs = listSongs(playlist.entries)
  const isEmpty = songs.length === 0

  const shuffle = () => {
    setShuffle(true)
    play(songs, Math.floor(Math.random() * songs.length), source)
  }

  return (
    <>
      <PlayCircle
        label={text(isPlaying ? 'player.pause' : 'shared.playAll')}
        size="large"
        isPlaying={isPlaying}
        isDisabled={isEmpty}
        onClick={isCurrent ? playOrPause : () => play(songs, 0, source)}
      />

      <IconButton
        label={text('player.shuffle')}
        Icon={ShuffleIcon}
        look="player"
        disabled={isEmpty}
        onClick={shuffle}
      />

      {playlist.is_mine ? (
        <EditPlaylist playlist={playlist} onChange={onChange} />
      ) : (
        <KeepButton playlist={playlist} onChange={onChange} />
      )}

      <IconButton
        label={text('songMenu.share')}
        Icon={ShareIcon}
        onClick={() => openWindow({ name: 'share', thing: { kind: 'playlist', playlist } })}
      />

      {isVisitor ? (
        <ButtonLink href={complaintAddress} look="quiet">
          {text('legal.complaint')}
        </ButtonLink>
      ) : (
        <PlaylistMenu playlist={playlist} />
      )}
    </>
  )
}
