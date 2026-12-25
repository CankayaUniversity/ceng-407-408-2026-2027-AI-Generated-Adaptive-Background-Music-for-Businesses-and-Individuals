import type { SoundEvent } from './engine'
import type { PlayerState } from './player-state'
import type { Song } from './song'
import type { Answer } from './songs-api'
import type { Sound } from './sound'

export type PlayerTools = {
  createSound: (report: (event: SoundEvent) => void) => Sound
  findAudioAddress: (songId: string) => string
  countPlay: (songId: string) => Promise<unknown>
  findSimilarSongs: (songId: string) => Promise<Answer<Song[]>>
}

export type StateAccess = {
  get: () => PlayerState
  set: (change: Partial<PlayerState>) => void
}
