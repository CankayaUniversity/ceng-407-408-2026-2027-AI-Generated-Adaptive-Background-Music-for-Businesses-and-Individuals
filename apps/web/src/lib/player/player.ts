import { useStore } from 'zustand'

import type { Player } from './player-state'
import { countPlay, findAudioAddress, findSimilarSongs } from './songs-api'
import { createSound } from './sound'
import { createPlayerStore } from './store'

export const player = createPlayerStore({
  createSound,
  findAudioAddress,
  countPlay,
  findSimilarSongs,
})

export function usePlayer<Value>(select: (player: Player) => Value): Value {
  return useStore(player, select)
}
