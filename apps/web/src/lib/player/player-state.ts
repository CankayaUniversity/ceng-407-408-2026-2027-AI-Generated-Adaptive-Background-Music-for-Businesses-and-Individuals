import { emptyQueue, type Queue } from './queue'
import type { Preferences, Song } from './song'

export type PlayerStatus = 'empty' | 'loading' | 'playing' | 'paused' | 'blocked' | 'failed'

export const repeats = ['off', 'all', 'one'] as const

export type Repeat = (typeof repeats)[number]

export const sleepChoices = ['off', '15', '30', '45', '60', 'song'] as const

export type SleepChoice = (typeof sleepChoices)[number]

export type PlayerState = {
  status: PlayerStatus
  queue: Queue
  source: string | null
  position: number
  length: number
  volume: number
  isMuted: boolean
  isShuffled: boolean
  repeat: Repeat
  sleep: SleepChoice
  preferences: Preferences | null
  followsRoom: boolean
  isSkipping: boolean
}

export type PlayerActions = {
  play: (songs: readonly Song[], start?: number, source?: string) => void
  jump: (key: number) => void
  resume: () => void
  pause: () => void
  toggle: () => void
  next: () => void
  previous: () => void
  seek: (seconds: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
  playNext: (songs: readonly Song[]) => void
  addToQueue: (songs: readonly Song[]) => void
  removeFromQueue: (key: number) => void
  moveInQueue: (key: number, place: number) => void
  updateSong: (song: Song) => void
  likeSong: (songId: string, isLiked: boolean) => void
  removeSong: (songId: string) => void
  clearQueue: () => void
  setShuffle: (isShuffled: boolean) => void
  setRepeat: (repeat: Repeat) => void
  setSleepTimer: (choice: SleepChoice) => void
  setPreferences: (preferences: Preferences | null) => void
  followRoom: (songs: readonly Song[]) => void
  leaveRoom: () => void
  restore: (saved: SavedPlayer) => void
  reset: () => void
}

export type Player = PlayerState & PlayerActions

export type SavedPlayer = Pick<
  PlayerState,
  'queue' | 'source' | 'position' | 'volume' | 'isMuted' | 'isShuffled' | 'repeat'
>

export const emptyPlayer: PlayerState = {
  status: 'empty',
  queue: emptyQueue,
  source: null,
  position: 0,
  length: 0,
  volume: 0.7,
  isMuted: false,
  isShuffled: false,
  repeat: 'off',
  sleep: 'off',
  preferences: null,
  followsRoom: false,
  isSkipping: false,
}

export function isActive(status: PlayerStatus): boolean {
  return status === 'playing' || status === 'loading'
}

export function findLength(queue: Queue): number {
  return (queue.current?.song.length_ms ?? 0) / 1000
}
