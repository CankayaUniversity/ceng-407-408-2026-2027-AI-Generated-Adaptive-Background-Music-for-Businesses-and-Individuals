import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { useMessages } from '@/components/use-messages'
import { writePlaylistAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

export function useDeletePlaylist({ id, title }: Schema<'PlaylistDetails'>) {
  const text = useTranslations('windows.delete')
  const router = useRouter()
  const { showUndo, showProblem } = useMessages()
  const address = { params: { path: { playlist_id: id } } }

  const restoration = api.useMutation('post', '/api/playlists/{playlist_id}/restore', {
    onSuccess: () => router.push(writePlaylistAddress(id)),
    onError: showProblem,
  })

  const deletion = api.useMutation('delete', '/api/playlists/{playlist_id}', {
    onSuccess: () => {
      router.push('/library')
      showUndo(text('done', { title }), () => restoration.mutate(address))
    },
    onError: showProblem,
  })

  return {
    isWaiting: deletion.isPending || deletion.isSuccess,
    deletePlaylist: () => deletion.mutate(address),
  }
}
