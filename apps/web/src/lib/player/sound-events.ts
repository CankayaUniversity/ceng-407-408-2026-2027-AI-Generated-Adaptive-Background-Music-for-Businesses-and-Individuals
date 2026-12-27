import { createBrokenSongs } from './broken-songs'
import { findFadeSeconds, isFadeDue, type SongTime } from './crossfade'
import type { SoundEvent } from './engine'
import type { Playback } from './playback'
import { findLength, isActive } from './player-state'
import type { StateAccess } from './player-tools'
import { goForward } from './queue'

export function createSoundEvents({ get, set }: StateAccess, findPlayback: () => Playback) {
  const brokenSongs = createBrokenSongs({ get, set }, findPlayback)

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
        brokenSongs.forget()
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
        brokenSongs.skip()
        break
      case 'interrupted':
        findPlayback().pause()
        findPlayback().loadAgainLater()
        break
    }
  }

  return { hear, goOn }
}
