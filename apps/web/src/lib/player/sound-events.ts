import { findFadeSeconds, isFadeDue, type SongTime } from './crossfade'
import type { SoundEvent } from './engine'
import type { Playback } from './playback'
import { findLength, isActive } from './player-state'
import type { StateAccess } from './player-tools'
import { goBackTo, goForward } from './queue'

const mostErrors = 3

type BrokenSong = { key: number; position: number }

export function createSoundEvents({ get, set }: StateAccess, findPlayback: () => Playback) {
  let errors = 0
  let firstBroken: BrokenSong | null = null

  async function goOn() {
    const playback = findPlayback()
    const { queue } = get()
    const next = goForward(queue)

    if (next) {
      playback.startSong(next)

      return
    }

    playback.stopAt(queue, 'loading')

    const result = await playback.findSimilarSongs()
    const isStillWaiting = get().status === 'loading' && get().queue.current === queue.current
    const found = goForward(get().queue)

    if (isStillWaiting && found) {
      playback.startSong(found)
    } else if (isStillWaiting) {
      playback.stopAt(queue, result === 'failed' ? 'failed' : 'paused')
    }
  }

  function finishSong() {
    const playback = findPlayback()
    const { queue, repeat, sleep } = get()

    if (sleep === 'song') {
      playback.setSleep('off')
      playback.stopAt(goForward(queue) ?? queue, 'paused')
    } else if (repeat === 'one') {
      playback.startSong(queue)
    } else {
      void goOn()
    }
  }

  function forgetErrors() {
    errors = 0
    firstBroken = null
    set({ isSkipping: false })
  }

  function stopAtFirstBroken({ key, position }: BrokenSong) {
    const { queue } = get()
    const earlier = goBackTo(queue, key)

    forgetErrors()
    findPlayback().stopAt(earlier ?? queue, 'failed', earlier ? position : 0)
  }

  function skipBrokenSong() {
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

  function follow({ position, length: measured }: SongTime) {
    const { queue, repeat, sleep, preferences, status } = get()
    const time = { position, length: measured || findLength(queue) }

    set(time)

    if (status !== 'playing') {
      return
    }

    findPlayback().follow(time)

    const next = goForward(queue)
    const wantedSeconds = repeat === 'one' || sleep === 'song' ? 0 : preferences?.crossfade_seconds

    if (next && isFadeDue(time, wantedSeconds ?? 0) && findPlayback().canFadeTo(next)) {
      const seconds = Math.min(findFadeSeconds(time, wantedSeconds ?? 0), time.length - position)

      findPlayback().startSong(next, { kind: 'fade', seconds })
    }
  }

  function hear(event: SoundEvent) {
    switch (event.kind) {
      case 'time':
        follow(event)
        break
      case 'playing':
        forgetErrors()
        set({ status: 'playing' })
        break
      case 'waiting':
        if (get().status === 'playing') {
          set({ status: 'loading' })
        }

        break
      case 'paused':
        if (isActive(get().status)) {
          set({ status: 'paused' })
        }

        break
      case 'blocked':
        set({ status: 'blocked' })
        break
      case 'ended':
        finishSong()
        break
      case 'failed':
        skipBrokenSong()
        break
    }
  }

  return { hear, goOn }
}
