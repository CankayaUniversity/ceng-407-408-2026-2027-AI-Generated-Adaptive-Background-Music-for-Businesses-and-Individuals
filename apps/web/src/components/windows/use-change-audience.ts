import { useChangeSong } from '@/components/use-change-song'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import { hasCode } from '@/lib/api/problem'
import type { Schema } from '@/lib/api/schema-type'

import type { SongOrPlaylist } from './thing'

const needsItsSongs = (problem: unknown) => hasCode(problem, 'playlist_has_private_songs')

export function useChangeAudience(thing: SongOrPlaylist, onChanged: () => void) {
  const { showProblem } = useMessages()
  const { changeSong, isWaiting } = useChangeSong()

  const playlist = api.useMutation('patch', '/api/playlists/{playlist_id}', {
    onError: (problem: unknown) => {
      if (!needsItsSongs(problem)) {
        showProblem(problem)
      }
    },
  })

  const songsProblem = needsItsSongs(playlist.error) ? playlist.error : null

  return {
    songsProblem,
    isWaiting: isWaiting || playlist.isPending,
    forgetSongsProblem: playlist.reset,

    changeAudience: (visibility: Schema<'Visibility'>) => {
      if (thing.kind === 'song') {
        changeSong(thing.song.id, { visibility }, onChanged)
      } else {
        playlist.mutate(
          {
            params: { path: { playlist_id: thing.playlist.id } },
            body: { visibility, shares_private_songs: songsProblem !== null },
          },
          { onSuccess: onChanged },
        )
      }
    },
  }
}
