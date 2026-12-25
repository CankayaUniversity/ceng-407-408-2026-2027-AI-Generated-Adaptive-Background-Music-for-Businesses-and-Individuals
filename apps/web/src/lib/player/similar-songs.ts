import type { PlayerState } from './player-state'
import { goForward, type Queue } from './queue'
import { extendList } from './queue-changes'
import type { Song } from './song'
import type { Answer } from './songs-api'

type Search = { key: number; request: Promise<Answer<Song[]>> }

type QueueAccess = {
  get: () => PlayerState
  changeQueue: (queue: Queue) => void
}

export type SimilarResult = 'unwanted' | 'found' | 'nothing' | 'failed'

export function createSimilarSongs(
  { get, changeQueue }: QueueAccess,
  find: (songId: string) => Promise<Answer<Song[]>>,
) {
  let search: Search | null = null

  function isWanted(): boolean {
    const { queue, repeat, preferences } = get()

    return repeat === 'off' && preferences?.plays_similar_songs === true && !goForward(queue)
  }

  return {
    add: async (): Promise<SimilarResult> => {
      const { current } = get().queue

      if (!current || !isWanted()) {
        return 'unwanted'
      }

      if (search?.key !== current.key) {
        search = { key: current.key, request: find(current.song.id) }
      }

      const answer = await search.request

      if (answer.kind !== 'done') {
        search = null

        return 'failed'
      }

      if (get().queue.current !== current || !isWanted()) {
        return 'unwanted'
      }

      const extended = extendList(get().queue, answer.data)

      if (extended.upcoming.length === 0) {
        return 'nothing'
      }

      changeQueue(extended)

      return 'found'
    },
    forget: () => {
      search = null
    },
  }
}
