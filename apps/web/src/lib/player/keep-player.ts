import type { StoreApi } from 'zustand/vanilla'

import { readOwn, saveOwn, type Owner } from '../own-storage'

import type { Player } from './player-state'
import { readSavedPlayer, writeSavedPlayer } from './saved-player'

const storageName = 'player'
const secondsBetweenSaves = 5

const savedChanges = ['queue', 'volume', 'isMuted', 'isShuffled', 'repeat', 'status'] as const

export function keepPlayer(store: StoreApi<Player>, owner: Owner): () => void {
  const text = readOwn(storageName, owner)
  const saved = text === null ? null : readSavedPlayer(text)
  let savedPosition = saved?.position ?? 0

  if (saved && store.getState().status === 'empty') {
    store.getState().restore(saved)
  }

  function save(player: Player) {
    savedPosition = player.position
    saveOwn(storageName, owner, writeSavedPlayer(player))
  }

  const saveBeforeLeaving = () => {
    if (store.getState().status === 'playing') {
      save(store.getState())
    }
  }

  const stop = store.subscribe((player, before) => {
    const isChanged = savedChanges.some((name) => player[name] !== before[name])
    const hasMoved = Math.abs(player.position - savedPosition) >= secondsBetweenSaves
    const isLookingForSong = player.isSkipping && player.status === 'loading'

    if (!isLookingForSong && (isChanged || hasMoved)) {
      save(player)
    }
  })

  window.addEventListener('pagehide', saveBeforeLeaving)

  return () => {
    stop()
    window.removeEventListener('pagehide', saveBeforeLeaving)
  }
}
