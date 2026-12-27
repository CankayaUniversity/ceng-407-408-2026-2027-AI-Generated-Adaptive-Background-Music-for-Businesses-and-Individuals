'use client'

import { useTranslations } from 'next-intl'

import { Tabs } from '@/components/tabs'
import { useAddressChoice } from '@/lib/use-address-choice'

import { LibraryPlaylists } from './library-playlists'
import { LikedSongs } from './liked-songs'
import { MySongs } from './my-songs'

const views = ['playlists', 'liked', 'mine'] as const

export function LibraryTabs() {
  const text = useTranslations()
  const [view, setView] = useAddressChoice('view', views, 'playlists')

  const contents = {
    playlists: { label: text('library.tabs.playlists'), content: <LibraryPlaylists /> },
    liked: { label: text('library.tabs.liked'), content: <LikedSongs /> },
    mine: { label: text('home.mine'), content: <MySongs /> },
  }

  return (
    <Tabs
      label={text('library.views')}
      tabs={views.map((value) => ({ value, ...contents[value] }))}
      value={view}
      onChange={setView}
    />
  )
}
