import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { Dialog } from '@/components/dialog'
import { useMessages } from '@/components/use-messages'
import { writePlaylistAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'

import { PlaylistForm } from './playlist-form'

const noTexts = { title: '', description: '' }

type NewPlaylistDialogProps = {
  children: (open: () => void) => ReactNode
}

export function NewPlaylistDialog({ children }: NewPlaylistDialogProps) {
  const text = useTranslations()
  const router = useRouter()
  const { showProblem } = useMessages()
  const [isOpen, setIsOpen] = useState(false)

  const creation = api.useMutation('post', '/api/playlists', {
    onSuccess: ({ id }) => {
      setIsOpen(false)
      router.push(writePlaylistAddress(id))
    },
    onError: showProblem,
  })

  return (
    <>
      {children(() => setIsOpen(true))}

      <Dialog title={text('windows.playlist.newTitle')} isOpen={isOpen} onOpenChange={setIsOpen}>
        <PlaylistForm
          first={noTexts}
          action={text('playlist.create')}
          isWaiting={creation.isPending}
          onSend={(texts) => creation.mutate({ body: { ...texts, song_ids: [] } })}
        />
      </Dialog>
    </>
  )
}
