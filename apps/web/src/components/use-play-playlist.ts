import { useMutation } from '@tanstack/react-query'

import { writePlaylistAddress } from '@/lib/addresses'
import { browserApi } from '@/lib/api/browser'
import { readData } from '@/lib/api/read-data'
import type { Schema } from '@/lib/api/schema-type'
import { usePlayer } from '@/lib/player/player'
import { isActive } from '@/lib/player/player-state'

import { useMessages } from './use-messages'

export function usePlayPlaylist({ id }: Pick<Schema<'PlaylistCard'>, 'id'>) {
  const source = writePlaylistAddress(id)
  const isCurrent = usePlayer((player) => player.source === source)
  const isPlaying = usePlayer(({ status }) => isActive(status)) && isCurrent
  const play = usePlayer((player) => player.play)
  const toggle = usePlayer((player) => player.toggle)
  const { showProblem } = useMessages()

  const start = useMutation({
    mutationFn: () =>
      readData(
        browserApi.GET('/api/playlists/{playlist_id}', { params: { path: { playlist_id: id } } }),
      ),
    onSuccess: ({ entries }) =>
      play(
        entries.flatMap(({ song }) => song ?? []),
        0,
        source,
      ),
    onError: showProblem,
  })

  return {
    source,
    isCurrent,
    isPlaying,
    isWaiting: start.isPending,
    playOrPause: isCurrent ? toggle : () => start.mutate(),
  }
}
