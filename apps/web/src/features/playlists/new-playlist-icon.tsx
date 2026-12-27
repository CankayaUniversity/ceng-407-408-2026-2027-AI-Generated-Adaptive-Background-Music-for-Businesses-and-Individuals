'use client'

import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { MovingPlus } from '@/components/moving-icon/action-icons'

import { NewPlaylistDialog } from './new-playlist-dialog'

export function NewPlaylistIcon() {
  const text = useTranslations('windows.playlist')

  return (
    <NewPlaylistDialog>
      {(open) => <IconButton label={text('newTitle')} Icon={MovingPlus} onClick={open} />}
    </NewPlaylistDialog>
  )
}
