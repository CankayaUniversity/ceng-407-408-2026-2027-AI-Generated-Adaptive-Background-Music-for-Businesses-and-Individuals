'use client'

import { useState } from 'react'

import { FullPlayer } from './full-player'
import { PlayerBar } from './player-bar'
import { usePlayer } from './player-provider'
import type { PlayerView } from './player-view'
import { SidePanel } from './side-panel'

export function Player() {
  const [view, setView] = useState<PlayerView>({ kind: 'bar' })
  const { current } = usePlayer().playlist

  if (!current) {
    return null
  }

  const close = () => setView({ kind: 'bar' })

  return (
    <>
      {view.kind === 'panel' && (
        <SidePanel
          tab={view.tab}
          onSelect={(tab) => setView({ kind: 'panel', tab })}
          onClose={close}
        />
      )}

      <PlayerBar view={view} onView={setView} />

      {view.kind === 'full' && (
        <FullPlayer
          tab={view.tab}
          onSelect={(tab) => setView({ kind: 'full', tab })}
          onClose={close}
        />
      )}
    </>
  )
}
