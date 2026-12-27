import type { StoreApi } from 'zustand/vanilla'

import { isActive, type Player } from './player-state'

export function playInOneTab(store: StoreApi<Player>): () => void {
  const channel = new BroadcastChannel('player')

  channel.addEventListener('message', () => store.getState().pause())

  const stop = store.subscribe(({ status }, before) => {
    if (isActive(status) && !isActive(before.status)) {
      channel.postMessage('playing')
    }
  })

  return () => {
    stop()
    channel.close()
  }
}
