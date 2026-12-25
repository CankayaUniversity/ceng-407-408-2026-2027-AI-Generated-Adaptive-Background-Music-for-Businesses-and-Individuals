import { useState } from 'react'

import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { isInWork, useNewestSongs } from '@/lib/song-status'

export function useOwnSongs(listed: Schema<'SongStatus'>[]) {
  const newest = useNewestSongs()
  const { showProblem } = useMessages()
  const [removed, setRemoved] = useState<readonly string[]>([])

  const deletion = api.useMutation('delete', '/api/songs/{song_id}', {
    onMutate: ({ params }) => setRemoved((earlier) => [...earlier, params.path.song_id]),
    onError: (problem, { params }) => {
      setRemoved((earlier) => earlier.filter((id) => id !== params.path.song_id))
      showProblem(problem)
    },
  })

  const findNewest = (song: Schema<'SongStatus'>) =>
    isInWork(song) ? (newest?.find(({ id }) => id === song.id) ?? song) : song

  return {
    songs: listed.filter(({ id }) => !removed.includes(id)).map(findNewest),

    remove: (id: string) => deletion.mutate({ params: { path: { song_id: id } } }),
  }
}
