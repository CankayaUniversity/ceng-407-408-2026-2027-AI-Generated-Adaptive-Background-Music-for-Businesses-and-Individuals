import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { TextField } from '@/components/text-field'
import type { Schema } from '@/lib/api/schema-type'
import { longestPlaylistTitle } from '@/lib/limits'

import { OwnPlaylists } from './own-playlists'
import { useAddSongs } from './use-add-songs'
import { WindowForm } from './window-form'

export function AddToPlaylist({ songs }: { songs: readonly Schema<'SongCard'>[] }) {
  const text = useTranslations('windows.playlist')
  const [title, setTitle] = useState('')
  const { addTo, createWith, isWaiting } = useAddSongs(songs)
  const wanted = title.trim()

  return (
    <>
      <OwnPlaylists isDisabled={isWaiting} onChoose={addTo} />

      <WindowForm onSend={() => createWith(wanted)}>
        <TextField
          label={text('newTitle')}
          example={text('example')}
          value={title}
          maxLength={longestPlaylistTitle}
          autoComplete="off"
          onChange={setTitle}
        />

        <Button type="submit" look="primary" isWide disabled={wanted === '' || isWaiting}>
          {text('create')}
        </Button>
      </WindowForm>
    </>
  )
}
