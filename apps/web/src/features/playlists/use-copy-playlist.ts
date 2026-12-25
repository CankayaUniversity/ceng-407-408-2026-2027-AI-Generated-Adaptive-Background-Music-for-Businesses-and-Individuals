import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { useMessages } from '@/components/use-messages'
import { writePlaylistAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

export function useCopyPlaylist({ id, title }: Schema<'PlaylistDetails'>) {
  const text = useTranslations('playlist')
  const router = useRouter()
  const { showMessage, showProblem } = useMessages()

  const { isPending, mutate } = api.useMutation('post', '/api/playlists/{playlist_id}/copy', {
    onSuccess: (copy) => {
      showMessage(text('copied', { title }))
      router.push(writePlaylistAddress(copy.id))
    },
    onError: showProblem,
  })

  return {
    isWaiting: isPending,
    copyPlaylist: () => mutate({ params: { path: { playlist_id: id } } }),
  }
}
