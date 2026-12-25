import { notifyManager, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import type { PlaylistChange } from './playlist-change'

type Playlist = Schema<'PlaylistDetails'>

export function usePlaylist(first: Playlist) {
  const { showProblem } = useMessages()
  const queryClient = useQueryClient()
  const [changes, setChanges] = useState<readonly PlaylistChange[]>([])
  const address = { params: { path: { playlist_id: first.id } } }
  const { queryKey } = api.queryOptions('get', '/api/playlists/{playlist_id}', address)

  const { data: saved = first } = api.useQuery('get', '/api/playlists/{playlist_id}', address, {
    initialData: first,
  })

  const { mutate } = useMutation({
    scope: { id: `playlist ${first.id}` },

    mutationFn: ({ save }: PlaylistChange) =>
      save(queryClient.getQueryData<Playlist>(queryKey) ?? first),

    onSuccess: (changed) => {
      queryClient.setQueryData(queryKey, changed)
    },

    onError: showProblem,

    onSettled: (_answer, problem, change) => {
      change.onEnd?.(problem === null)

      notifyManager.schedule(() =>
        setChanges((earlier) => earlier.filter((other) => other !== change)),
      )
    },
  })

  return {
    playlist: changes.reduce((playlist, { show }) => show(playlist), saved),

    changePlaylist: (change: PlaylistChange) => {
      setChanges((earlier) => [...earlier, change])
      mutate(change)
    },
  }
}
