import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import type { Schema } from '@/lib/api/schema-type'
import { useMe } from '@/lib/session/session-provider'

import { EditSongs } from './edit-songs'
import type { PlaylistChange } from './playlist-change'
import { SongsToPlay } from './songs-to-play'
import { useRemoveSongs } from './use-remove-songs'

type PlaylistSongsProps = {
  playlist: Schema<'PlaylistDetails'>
  onChange: (change: PlaylistChange) => void
}

export function PlaylistSongs({ playlist, onChange }: PlaylistSongsProps) {
  const text = useTranslations('playlist')
  const shared = useTranslations('shared')
  const isVisitor = useMe() === null
  const [isEditing, setIsEditing] = useState(false)
  const removeSongs = useRemoveSongs(playlist, onChange)

  const startEditing = (
    <Button onClick={() => setIsEditing(true)}>
      {text(playlist.is_mine ? 'editSongs' : 'chooseSongs')}
    </Button>
  )

  const stopEditing = (
    <Button look="primary" onClick={() => setIsEditing(false)}>
      {shared('done')}
    </Button>
  )

  return (
    <Card
      plain
      title={text('songs')}
      action={!isVisitor && (isEditing ? stopEditing : startEditing)}
    >
      {isEditing ? (
        <EditSongs playlist={playlist} onChange={onChange} onRemove={removeSongs} />
      ) : (
        <SongsToPlay playlist={playlist} onRemove={removeSongs} />
      )}
    </Card>
  )
}
