import { ShareIcon } from '@heroicons/react/24/outline'
import { ArrowsRightLeftIcon, PlayIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { openWindow } from '@/components/windows/window-store'
import type { Schema } from '@/lib/api/schema-type'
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
  const songs = listSongs(playlist.entries)
  const isEmpty = songs.length === 0

  const shuffle = () => {
    setShuffle(true)
    play(songs, Math.floor(Math.random() * songs.length))
  }

  return (
    <>
      <Button look="primary" disabled={isEmpty} onClick={() => play(songs)}>
        <PlayIcon aria-hidden="true" />

        {text('shared.playAll')}
      </Button>

      <Button disabled={isEmpty} onClick={shuffle}>
        <ArrowsRightLeftIcon aria-hidden="true" />

        {text('player.shuffle')}
      </Button>

      {playlist.is_mine ? (
        <EditPlaylist playlist={playlist} onChange={onChange} />
      ) : (
        <KeepButton playlist={playlist} onChange={onChange} />
      )}

      <Button
        look="quiet"
        onClick={() => openWindow({ name: 'share', thing: { kind: 'playlist', playlist } })}
      >
        <ShareIcon aria-hidden="true" />

        {text('songMenu.share')}
      </Button>

      {!isVisitor && <PlaylistMenu playlist={playlist} />}
    </>
  )
}
