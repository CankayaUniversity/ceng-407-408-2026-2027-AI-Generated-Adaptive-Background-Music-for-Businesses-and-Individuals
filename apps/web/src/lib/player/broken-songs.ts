import type { Playback } from './playback'
import { isActive } from './player-state'
import type { StateAccess } from './player-tools'
import { goBackTo, goForward } from './queue'

const mostErrors = 3

type BrokenSong = { key: number; position: number }

export function createBrokenSongs({ get, set }: StateAccess, findPlayback: () => Playback) {
  let errors = 0
  let firstBroken: BrokenSong | null = null

  function forget() {
    errors = 0
    firstBroken = null
    set({ isSkipping: false })
  }

  function stopAtFirstBroken({ key, position }: BrokenSong) {
    const { queue } = get()
    const earlier = goBackTo(queue, key)

    forget()
    findPlayback().stopAt(earlier ?? queue, 'failed', earlier ? position : 0)
  }

  function skip() {
    const { queue, position, status } = get()
    const next = goForward(queue)

    if (!queue.current) {
      return
    }

    if (!isActive(status)) {
      findPlayback().loadAgainLater()

      return
    }

    errors += 1
    firstBroken ??= { key: queue.current.key, position }

    if (next && errors < mostErrors) {
      set({ isSkipping: true })
      findPlayback().startSong(next)
    } else {
      stopAtFirstBroken(firstBroken)
    }
  }

  return { forget, skip }
}
