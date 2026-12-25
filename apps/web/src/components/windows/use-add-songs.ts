import { useTranslations } from 'next-intl'

import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { closeWindow } from './window-store'

export function useAddSongs(songs: readonly Schema<'SongCard'>[]) {
  const text = useTranslations('windows.playlist')
  const { showMessage, showProblem } = useMessages()
  const addition = api.useMutation('post', '/api/playlists/{playlist_id}/songs')
  const creation = api.useMutation('post', '/api/playlists')
  const songIds = songs.map(({ id }) => id)

  const finish = (title: string) => {
    closeWindow()
    showMessage(text('added', { title }))
  }

  return {
    isWaiting: addition.isPending || creation.isPending,

    addTo: ({ id, title }: Schema<'PlaylistCard'>) =>
      addition.mutate(
        { params: { path: { playlist_id: id } }, body: { song_ids: songIds } },
        {
          onSuccess: ({ added }) => {
            if (added > 0) {
              finish(title)
            } else {
              showMessage(text('known', { title, count: songs.length }))
            }
          },
          onError: showProblem,
        },
      ),

    createWith: (title: string) =>
      creation.mutate(
        { body: { title, description: '', song_ids: songIds } },
        { onSuccess: () => finish(title), onError: showProblem },
      ),
  }
}
