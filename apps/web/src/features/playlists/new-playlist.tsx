'use client'

import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'

import { NewPlaylistDialog } from './new-playlist-dialog'

export function NewPlaylist() {
  const text = useTranslations('windows.playlist')

  return (
    <NewPlaylistDialog>
      {(open) => (
        <Button look="primary" onClick={open}>
          {text('newTitle')}
        </Button>
      )}
    </NewPlaylistDialog>
  )
}
