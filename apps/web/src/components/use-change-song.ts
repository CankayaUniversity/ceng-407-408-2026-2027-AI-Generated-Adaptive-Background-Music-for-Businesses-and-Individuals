import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { player } from '@/lib/player/player'

import { useMessages } from './use-messages'

export function useChangeSong() {
  const { showProblem } = useMessages()

  const change = api.useMutation('patch', '/api/songs/{song_id}', {
    onSuccess: (song) => player.getState().updateSong(song),
    onError: showProblem,
  })

  return {
    isWaiting: change.isPending,

    changeSong: (songId: string, body: Schema<'ChangedSong'>, onChanged: () => void) =>
      change.mutate({ params: { path: { song_id: songId } }, body }, { onSuccess: onChanged }),
  }
}
