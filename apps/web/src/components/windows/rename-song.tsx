import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { DialogActions } from '@/components/dialog-actions'
import { TextField } from '@/components/text-field'
import { useChangeSong } from '@/components/use-change-song'
import type { Schema } from '@/lib/api/schema-type'
import { longestSongTitle } from '@/lib/limits'

import { WindowForm } from './window-form'
import { closeWindow } from './window-store'

export function RenameSong({ song }: { song: Schema<'SongCard'> }) {
  const text = useTranslations()
  const [title, setTitle] = useState(song.title)
  const { changeSong, isWaiting } = useChangeSong()
  const wanted = title.trim()

  return (
    <WindowForm onSend={() => changeSong(song.id, { title: wanted }, closeWindow)}>
      <TextField
        label={text('windows.rename.field')}
        value={title}
        maxLength={longestSongTitle}
        autoComplete="off"
        onChange={setTitle}
      />

      <DialogActions>
        <Button type="submit" look="primary" disabled={wanted === '' || isWaiting}>
          {text('shared.save')}
        </Button>
      </DialogActions>
    </WindowForm>
  )
}
