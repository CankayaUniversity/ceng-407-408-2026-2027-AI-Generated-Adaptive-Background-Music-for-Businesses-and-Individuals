import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { DialogActions } from '@/components/dialog-actions'
import { TextArea } from '@/components/text-area'
import { TextField } from '@/components/text-field'
import { WindowForm } from '@/components/windows/window-form'
import { longestPlaylistDescription, longestPlaylistTitle } from '@/lib/limits'

export type PlaylistTexts = {
  title: string
  description: string
}

type PlaylistFormProps = {
  first: PlaylistTexts
  action: string
  isWaiting?: boolean
  onSend: (texts: PlaylistTexts) => void
}

export function PlaylistForm({ first, action, isWaiting = false, onSend }: PlaylistFormProps) {
  const text = useTranslations()
  const [title, setTitle] = useState(first.title)
  const [description, setDescription] = useState(first.description)
  const wanted = { title: title.trim(), description: description.trim() }

  return (
    <WindowForm onSend={() => onSend(wanted)}>
      <TextField
        label={text('playlist.name')}
        example={text('windows.playlist.example')}
        value={title}
        maxLength={longestPlaylistTitle}
        autoComplete="off"
        onChange={setTitle}
      />

      <TextArea
        label={text('playlist.description')}
        isOptional
        longest={longestPlaylistDescription}
        value={description}
        onChange={setDescription}
      />

      <DialogActions>
        <Button type="submit" look="primary" disabled={wanted.title === '' || isWaiting}>
          {action}
        </Button>
      </DialogActions>
    </WindowForm>
  )
}
