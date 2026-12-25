import type { SongTime } from './crossfade'
import type { SoundEvent } from './engine'
import { createPlayCounter } from './play-counter'
import { emptyPlayer, findLength, isActive } from './player-state'
import { planNextRound } from './next-round'
import type { PlayerTools, StateAccess } from './player-tools'
import { goForward, type Queue } from './queue'
import { createSimilarSongs } from './similar-songs'
import { createSleepTimer } from './sleep-timer'
import { createSoundSource } from './sound-source'

type SongStart = { kind: 'now'; position: number } | { kind: 'fade'; seconds: number }

export type Playback = ReturnType<typeof createPlayback>

export function createPlayback(
  { get, set }: StateAccess,
  tools: PlayerTools,
  onSound: (event: SoundEvent) => void,
) {
  let loadedKey: number | null = null

  const similar = createSimilarSongs({ get, changeQueue }, tools.findSimilarSongs)

  const counter = createPlayCounter({ get, set }, tools.countPlay)

  const source = createSoundSource({ get, set }, tools.createSound, (event) => {
    if (loadedKey !== null) {
      onSound(event)
    }
  })

  const sleepTimer = createSleepTimer({ get, set }, source.find, pause)

  function prepareNext() {
    const { queue, repeat } = get()
    const next = goForward(queue)?.current

    if (loadedKey !== null) {
      source.find()?.prepare(next && repeat !== 'one' ? tools.findAudioAddress(next.song.id) : null)
      void similar.add()
    }
  }

  function changeQueue(queue: Queue) {
    set({ queue: planNextRound(queue, get()) })

    if (get().status === 'empty' && queue.current) {
      set({ status: 'paused', length: findLength(queue) })
    }

    prepareNext()
  }

  function startSong(queue: Queue, start: SongStart = { kind: 'now', position: 0 }) {
    if (!queue.current) {
      return
    }

    const address = tools.findAudioAddress(queue.current.song.id)
    const position = start.kind === 'now' ? start.position : 0
    const sound = source.open()

    loadedKey = queue.current.key

    set({
      queue: planNextRound(queue, get()),
      status: 'loading',
      position,
      length: findLength(queue),
    })

    counter.start(position)
    sleepTimer.watchAgain()

    if (start.kind === 'now') {
      sound.start(address, position)
    } else {
      sound.fadeTo(address, start.seconds)
    }

    prepareNext()
  }

  function pause() {
    if (isActive(get().status)) {
      source.find()?.pause()
      set({ status: 'paused' })
    }
  }

  return {
    applyVolume: source.applyVolume,
    changeQueue,
    findSimilarSongs: similar.add,
    pause,
    setSleep: sleepTimer.choose,
    startSong,
    canFadeTo: ({ current }: Queue) =>
      current !== null &&
      source.find()?.canFadeTo(tools.findAudioAddress(current.song.id)) === true,
    follow: (time: SongTime) => {
      counter.listen(time)
      sleepTimer.follow(time)
    },
    resume: () => {
      const { queue, position, status } = get()

      if (isActive(status)) {
        return
      }

      if (queue.current && loadedKey === queue.current.key) {
        set({ status: 'loading' })
        sleepTimer.watchAgain()
        source.find()?.resume()
      } else {
        startSong(queue, { kind: 'now', position })
      }
    },
    seek: (position: number) => {
      set({ position })
      counter.jump(position)
      sleepTimer.watchAgain()

      if (loadedKey !== null) {
        source.find()?.seek(position)
      }
    },
    loadAgainLater: () => {
      loadedKey = null
    },
    stopAt: (queue: Queue, status: 'loading' | 'paused' | 'failed', position = 0) => {
      loadedKey = null
      source.find()?.pause()
      set({ queue: planNextRound(queue, get()), status, position, length: findLength(queue) })
    },
    reset: () => {
      loadedKey = null
      source.find()?.stop()
      sleepTimer.choose('off')
      similar.forget()
      set(emptyPlayer)
    },
  }
}
