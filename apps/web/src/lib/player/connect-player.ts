import type { Owner } from '../own-storage'

import { keepPlayer } from './keep-player'
import { connectMediaKeys } from './media-session'
import { playInOneTab } from './one-tab'
import { player } from './player'

let listener: Owner | undefined

export function connectPlayer(owner: Owner): () => void {
  if (listener !== undefined && listener !== owner) {
    player.getState().reset()
  }

  listener = owner

  const connections = [keepPlayer(player, owner), playInOneTab(player), connectMediaKeys(player)]

  return () => connections.forEach((disconnect) => disconnect())
}
