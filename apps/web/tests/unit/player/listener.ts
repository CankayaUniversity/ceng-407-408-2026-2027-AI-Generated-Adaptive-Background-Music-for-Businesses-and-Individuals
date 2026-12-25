import type { SoundEvent } from '../../../src/lib/player/engine'
import type { PlayerState } from '../../../src/lib/player/player-state'
import type { Preferences, Song } from '../../../src/lib/player/song'
import type { Answer } from '../../../src/lib/player/songs-api'
import type { Sound } from '../../../src/lib/player/sound'
import { createPlayerStore } from '../../../src/lib/player/store'
import { createSongs } from './songs'

export const usualPreferences: Preferences = {
  allows_photos: true,
  crossfade_seconds: 0,
  keeps_history: true,
  plays_similar_songs: false,
  tells_about_followers: true,
}

export function createListener(preferences: Partial<Preferences> = {}) {
  const calls: string[] = []
  const counted: string[] = []
  const similar: Record<string, Answer<Song[]>> = {}
  let report: (event: SoundEvent) => void = () => calls.push('early')
  let isLoaded = true

  const write =
    (name: string) =>
    (...values: (string | number | null)[]) => {
      calls.push([name, ...values].join(' '))
    }

  const sound: Sound = {
    start: write('start'),
    resume: write('resume'),
    pause: write('pause'),
    stop: write('stop'),
    seek: write('seek'),
    prepare: write('prepare'),
    fadeTo: write('fade'),
    setVolume: write('volume'),
    fadeOut: write('quiet'),
    endFadeOut: write('loud'),
    canFadeTo: () => isLoaded,
  }

  const store = createPlayerStore({
    createSound: (onEvent) => {
      report = onEvent

      return sound
    },
    findAudioAddress: (songId) => songId,
    countPlay: (songId) => {
      counted.push(songId)

      return Promise.resolve({ kind: 'done', data: undefined })
    },
    findSimilarSongs: (songId) =>
      Promise.resolve(similar[songId] ?? { kind: 'done', data: createSongs('') }),
  })

  const player = store.getState()

  player.setPreferences({ ...usualPreferences, ...preferences })

  return {
    store,
    player,
    counted,
    similar,
    hear: (kind: Exclude<SoundEvent['kind'], 'time'>) => report({ kind }),
    listenTo: (position: number) => report({ kind: 'time', position, length: 120 }),
    readState: (): PlayerState => store.getState(),
    takeCalls: () => calls.splice(0),
    loseConnection: () => {
      isLoaded = false
    },
    readQueue: () => {
      const { current, upcoming } = store.getState().queue

      return `${current?.song.id ?? ''}|${upcoming.map(({ song }) => song.id).join('')}`
    },
  }
}

export function startListening(ids: string, start = 0, preferences: Partial<Preferences> = {}) {
  const listener = createListener(preferences)

  listener.player.play(createSongs(ids), start)
  listener.hear('playing')

  return listener
}
