import { useTranslations } from 'next-intl'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { player } from '@/lib/player/player'

import { closeWindow } from './window-store'

type DeleteSongProps = {
  song: Schema<'SongCard'> | undefined
  isOpen: boolean
  onDeleted: (() => void) | undefined
}

export function DeleteSong({ song, isOpen, onDeleted }: DeleteSongProps) {
  const text = useTranslations('windows.delete')
  const { showMessage, showProblem } = useMessages()
  const deletion = api.useMutation('delete', '/api/songs/{song_id}')
  const title = song?.title ?? ''

  const deleteSong = (id: string) =>
    deletion.mutate(
      { params: { path: { song_id: id } } },
      {
        onSuccess: () => {
          player.getState().removeSong(id)
          closeWindow()
          showMessage(text('done', { title }))
          onDeleted?.()
        },
        onError: showProblem,
      },
    )

  return (
    <ConfirmDialog
      title={text('title', { title })}
      description={text('description')}
      action={text('action')}
      isDangerous
      isWaiting={deletion.isPending}
      isOpen={isOpen}
      onOpenChange={closeWindow}
      onConfirm={() => song && deleteSong(song.id)}
    />
  )
}
