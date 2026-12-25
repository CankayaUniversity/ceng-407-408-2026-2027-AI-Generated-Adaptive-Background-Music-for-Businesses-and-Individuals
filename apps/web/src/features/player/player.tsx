'use client'

import { Drawer } from '@base-ui/react/drawer'
import { AnimatePresence } from 'motion/react'
import { useEffect, useState } from 'react'

import { connectPlayer } from '@/lib/player/connect-player'
import { player, usePlayer } from '@/lib/player/player'
import { useMe } from '@/lib/session/session-provider'

import { FullPlayer } from './full-player'
import { PlayerBar } from './player-bar'
import { findPlayerKey } from './player-keys'
import type { PlayerView } from './player-view'
import { SidePanel } from './side-panel'

function listenToKeys() {
  const press = (event: KeyboardEvent) => {
    const playerKey = findPlayerKey(event)

    if (playerKey && player.getState().queue.current) {
      event.preventDefault()
      playerKey.use(player.getState())
    }
  }

  window.addEventListener('keydown', press)

  return () => window.removeEventListener('keydown', press)
}

export function Player() {
  const [view, setView] = useState<PlayerView>({ place: 'bar', tab: 'now' })
  const song = usePlayer(({ queue }) => queue.current?.song)
  const me = useMe()
  const owner = me?.id ?? null
  const preferences = me?.preferences ?? null

  useEffect(() => connectPlayer(owner), [owner])
  useEffect(listenToKeys, [])
  useEffect(() => player.getState().setPreferences(preferences), [preferences])

  if (!song) {
    return null
  }

  const close = () => setView({ ...view, place: 'bar' })
  const parts = { song, tab: view.tab, onClose: close }

  return (
    <>
      <AnimatePresence>
        {view.place === 'panel' && (
          <SidePanel {...parts} onSelect={(tab) => setView({ place: 'panel', tab })} />
        )}
      </AnimatePresence>

      <Drawer.Root
        open={view.place === 'full'}
        onOpenChange={(isOpen) => setView({ place: isOpen ? 'full' : 'bar', tab: 'now' })}
      >
        <PlayerBar song={song} view={view} onView={setView} />

        <FullPlayer {...parts} onSelect={(tab) => setView({ place: 'full', tab })} />
      </Drawer.Root>
    </>
  )
}
