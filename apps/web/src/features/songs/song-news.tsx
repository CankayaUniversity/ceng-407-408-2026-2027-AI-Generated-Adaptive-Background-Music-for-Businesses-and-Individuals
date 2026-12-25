'use client'

import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent, useRef } from 'react'

import { useMessages } from '@/components/use-messages'
import { createAddress } from '@/lib/addresses'
import { announceChange } from '@/lib/api/announce-change'
import type { Schema } from '@/lib/api/schema-type'
import { player } from '@/lib/player/player'
import { isActive } from '@/lib/player/player-state'
import type { Song } from '@/lib/player/song'
import { isInWork, useNewestSongs } from '@/lib/song-status'

export function SongNews() {
  const text = useTranslations()
  const isOnPage = usePathname() === createAddress
  const { showMessage, showChoice } = useMessages()
  const newest = useNewestSongs()
  const songsInWork = useRef(new Set<string>())

  function playOrOffer(song: Song) {
    const { status, followsRoom, addToQueue, play } = player.getState()
    const { title } = song

    if (!isOnPage || followsRoom) {
      showChoice(text('songProgress.news', { title }), {
        label: text('player.play'),
        onSelect: () => play([song]),
      })
    } else if (isActive(status)) {
      addToQueue([song])
      showMessage(text('songMenu.queued', { title }))
    } else {
      play([song])
    }
  }

  const tellAboutEnd = useEffectEvent(({ state, song }: Schema<'SongStatus'>) => {
    if (state === 'ready' && song) {
      announceChange('song ready')
      playOrOffer(song)
    } else if (state !== 'canceled') {
      announceChange('song failed')
    }
  })

  useEffect(() => {
    for (const status of newest ?? []) {
      if (isInWork(status)) {
        songsInWork.current.add(status.id)
      } else if (songsInWork.current.delete(status.id)) {
        tellAboutEnd(status)
      }
    }
  }, [newest])

  return null
}
