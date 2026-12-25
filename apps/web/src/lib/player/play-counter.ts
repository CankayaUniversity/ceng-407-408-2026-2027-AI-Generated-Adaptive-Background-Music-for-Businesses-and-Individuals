import type { SongTime } from './crossfade'
import type { PlayerTools, StateAccess } from './player-tools'

const secondsForPlay = 30

export function createPlayCounter({ get }: StateAccess, countPlay: PlayerTools['countPlay']) {
  let last = 0
  let listened = 0
  let isCounted = false

  return {
    start: (position: number) => {
      last = position
      listened = 0
      isCounted = false
    },
    jump: (position: number) => {
      last = position
    },
    listen: ({ position, length }: SongTime) => {
      listened += Math.max(0, position - last)
      last = position

      const { queue, preferences } = get()
      const isPlay = !isCounted && listened >= Math.min(secondsForPlay, length - 1)

      if (isPlay && queue.current && preferences) {
        isCounted = true
        void countPlay(queue.current.song.id)
      }
    },
  }
}
