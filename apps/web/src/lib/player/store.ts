import { createStore } from 'zustand/vanilla'

import { createPlayback } from './playback'
import { emptyPlayer, isActive, type Player } from './player-state'
import type { PlayerTools } from './player-tools'
import { arrange, goBack, jumpTo, mixEntries, startQueue, type Queue } from './queue'
import {
  addLater,
  addNext,
  clearUpcoming,
  likeSong,
  moveEntry,
  removeEntry,
  removeSong,
  replaceUpcoming,
  updateSong,
} from './queue-changes'
import { createSoundEvents } from './sound-events'

const secondsForPrevious = 3
const usualVolume = 0.7

export function createPlayerStore(tools: PlayerTools) {
  return createStore<Player>()((set, get) => {
    const events = createSoundEvents({ get, set }, () => playback)
    const playback = createPlayback({ get, set }, tools, events.hear)
    const { changeQueue, startSong } = playback

    const chooseSong = (queue: Queue) => {
      set({ followsRoom: false })
      startSong(queue)
    }

    const chooseQueue = (queue: Queue) => {
      set({ followsRoom: false })
      changeQueue(queue)
    }

    return {
      ...emptyPlayer,

      play: (songs, start = 0, source) => {
        const { queue, isShuffled } = get()

        set({ source: source ?? null })
        chooseSong(startQueue(queue, songs, start, isShuffled ? mixEntries : null))
      },

      jump: (key) => chooseSong(jumpTo(get().queue, key)),

      resume: playback.resume,

      pause: playback.pause,

      toggle: () => (isActive(get().status) ? playback.pause() : playback.resume()),

      next: () => {
        if (get().queue.current) {
          void events.goOn()
        }
      },

      previous: () => {
        const { position, queue, isShuffled } = get()
        const earlier = position > secondsForPrevious ? null : goBack(queue, isShuffled)

        if (earlier) {
          startSong(earlier)
        } else {
          playback.seek(0)
        }
      },

      seek: (seconds) => playback.seek(Math.min(Math.max(0, seconds), get().length)),

      setVolume: (volume) => {
        set({ volume: Math.min(Math.max(0, volume), 1), isMuted: false })
        playback.applyVolume()
      },

      toggleMute: () => {
        const { volume, isMuted } = get()

        set(volume === 0 ? { volume: usualVolume, isMuted: false } : { isMuted: !isMuted })
        playback.applyVolume()
      },

      playNext: (songs) => chooseQueue(addNext(get().queue, songs)),

      addToQueue: (songs) => chooseQueue(addLater(get().queue, songs)),

      removeFromQueue: (key) => chooseQueue(removeEntry(get().queue, key)),

      moveInQueue: (key, place) => chooseQueue(moveEntry(get().queue, key, place)),

      updateSong: (song) => changeQueue(updateSong(get().queue, song)),

      likeSong: (songId, isLiked) => changeQueue(likeSong(get().queue, songId, isLiked)),

      removeSong: (songId) => changeQueue(removeSong(get().queue, songId)),

      clearQueue: () => chooseQueue(clearUpcoming(get().queue)),

      setShuffle: (isShuffled) => {
        set({ isShuffled })
        changeQueue(arrange(get().queue, isShuffled ? mixEntries : null))
      },

      setRepeat: (repeat) => {
        set({ repeat })
        changeQueue(get().queue)
      },

      setSleepTimer: playback.setSleep,

      setPreferences: (preferences) => {
        set({ preferences })
        changeQueue(get().queue)
      },

      followRoom: (songs) => {
        const { queue, status, followsRoom } = get()

        if (queue.current && (followsRoom || isActive(status))) {
          changeQueue(songs.length > 0 ? replaceUpcoming(queue, songs) : queue)
        } else {
          startSong(startQueue(queue, songs, 0, null))
        }

        set({ followsRoom: true, source: null })
      },

      leaveRoom: () => set({ followsRoom: false }),

      restore: (saved) => {
        set({ ...saved })
        changeQueue(saved.queue)
      },

      reset: playback.reset,
    }
  })
}
