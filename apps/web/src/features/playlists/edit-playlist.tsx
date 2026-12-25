import { PencilIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Dialog } from '@/components/dialog'
import type { Schema } from '@/lib/api/schema-type'

import { changeTexts, type PlaylistChange } from './playlist-change'
import { PlaylistForm, type PlaylistTexts } from './playlist-form'

type EditPlaylistProps = {
  playlist: Schema<'PlaylistDetails'>
  onChange: (change: PlaylistChange) => void
}

export function EditPlaylist({ playlist, onChange }: EditPlaylistProps) {
  const text = useTranslations()
  const [isOpen, setIsOpen] = useState(false)
  const [isWaiting, setIsWaiting] = useState(false)

  function save(texts: PlaylistTexts) {
    setIsWaiting(true)

    onChange({
      ...changeTexts(texts),
      onEnd: (isSaved) => {
        setIsWaiting(false)

        if (isSaved) {
          setIsOpen(false)
        }
      },
    })
  }

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>
        <PencilIcon aria-hidden="true" />

        {text('playlist.edit')}
      </Button>

      <Dialog title={text('playlist.editTitle')} isOpen={isOpen} onOpenChange={setIsOpen}>
        <PlaylistForm
          first={playlist}
          action={text('shared.save')}
          isWaiting={isWaiting}
          onSend={save}
        />
      </Dialog>
    </>
  )
}
