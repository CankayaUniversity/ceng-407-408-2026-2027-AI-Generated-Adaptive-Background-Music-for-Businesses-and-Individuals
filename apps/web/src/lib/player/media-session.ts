import type { StoreApi } from 'zustand/vanilla'

import { isActive, type Player } from './player-state'

type Handler = (player: Player, details: MediaSessionActionDetails) => void

const usualStep = 10

const handlers: [MediaSessionAction, Handler][] = [
  ['play', (player) => player.resume()],
  ['pause', (player) => player.pause()],
  ['previoustrack', (player) => player.previous()],
  ['nexttrack', (player) => player.next()],
  ['seekto', (player, { seekTime }) => player.seek(seekTime ?? player.position)],
  ['seekbackward', (player, step) => player.seek(player.position - (step.seekOffset ?? usualStep))],
  ['seekforward', (player, step) => player.seek(player.position + (step.seekOffset ?? usualStep))],
]

function describe({ queue }: Player): MediaMetadata | null {
  return (
    queue.current &&
    new MediaMetadata({
      title: queue.current.song.title,
      artist: queue.current.song.maker.name,
    })
  )
}

function show(session: MediaSession, player: Player, before: Player | null) {
  if (player.queue.current !== before?.queue.current) {
    session.metadata = describe(player)
  }

  if (player.status !== before?.status) {
    session.playbackState = isActive(player.status) ? 'playing' : 'paused'
  }

  if (player.length > 0 && player.position !== before?.position) {
    session.setPositionState({
      duration: player.length,
      position: Math.min(player.position, player.length),
    })
  }
}

export function connectMediaKeys(store: StoreApi<Player>): () => void {
  const session = navigator.mediaSession

  handlers.forEach(([action, handler]) =>
    session.setActionHandler(action, (details) => handler(store.getState(), details)),
  )

  show(session, store.getState(), null)

  const stop = store.subscribe((player, before) => show(session, player, before))

  return () => {
    stop()
    handlers.forEach(([action]) => session.setActionHandler(action, null))
  }
}
