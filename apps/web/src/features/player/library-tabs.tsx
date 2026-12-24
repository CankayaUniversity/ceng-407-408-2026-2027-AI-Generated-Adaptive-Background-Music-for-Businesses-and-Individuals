'use client'

import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { Card } from '@/components/card'
import { ChoiceGroup } from '@/components/choice-group'

import { usePlayer } from './player-provider'
import { SongList } from './song-list'

const tabs = ['playlists', 'liked', 'mine'] as const

type Tab = (typeof tabs)[number]

export function LibraryTabs() {
  const text = useTranslations('library')
  const { liked } = usePlayer().playlist
  const [tab, setTab] = useState<Tab>('playlists')
  const counts: Record<Tab, number> = { playlists: 0, liked: liked.length, mine: 0 }

  const panels: Record<Tab, ReactNode> = {
    playlists: <p>{text('empty')}</p>,
    liked: liked.length > 0 ? <SongList songs={liked} /> : <p>{text('likedEmpty')}</p>,
    mine: <p>{text('mineEmpty')}</p>,
  }

  return (
    <>
      <ChoiceGroup
        label={text('views')}
        look="tabs"
        choices={tabs.map((value) => ({
          value,
          label: text(`tabs.${value}`, { count: counts[value] }),
        }))}
        value={tab}
        onChange={setTab}
      />

      <Card title={text(`titles.${tab}`)}>{panels[tab]}</Card>
    </>
  )
}
