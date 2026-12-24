'use client'

import { createContext, useContext, type ReactNode } from 'react'

import { useMediaControls } from './use-media-controls'
import { usePlayerEngine } from './use-player-engine'

const PlayerContext = createContext<ReturnType<typeof usePlayerEngine> | null>(null)

export function PlayerProvider({ children }: { children: ReactNode }) {
  const player = usePlayerEngine()

  useMediaControls(player)

  return <PlayerContext value={player}>{children}</PlayerContext>
}

export function usePlayer() {
  const player = useContext(PlayerContext)

  if (!player) {
    throw new Error('usePlayer needs a PlayerProvider')
  }

  return player
}
