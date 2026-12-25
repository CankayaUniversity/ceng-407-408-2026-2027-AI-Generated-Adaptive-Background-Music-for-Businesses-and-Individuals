'use client'

import { useFormatter, useTranslations } from 'next-intl'

import { Tabs } from '@/components/tabs'
import { api } from '@/lib/api/browser'
import { joinPages, pageByPage, type ListQuery } from '@/lib/api/pages'
import { useAllPages } from '@/lib/api/use-all-pages'
import { useAddressChoice } from '@/lib/use-address-choice'

import { LibraryPlaylists } from './library-playlists'
import { LikedSongs } from './liked-songs'
import { MySongs } from './my-songs'

const views = ['playlists', 'liked', 'mine'] as const

export function LibraryTabs() {
  const text = useTranslations('library')
  const format = useFormatter()
  const [view, setView] = useAddressChoice('view', views, 'playlists')
  const playlists = api.useInfiniteQuery('get', '/api/playlists', {}, pageByPage)
  const liked = api.useInfiniteQuery('get', '/api/songs/liked', {}, pageByPage)
  const mine = api.useInfiniteQuery('get', '/api/songs', {}, pageByPage)

  useAllPages(playlists)
  useAllPages(liked)
  useAllPages(mine)

  const writeCount = ({ data, hasNextPage }: ListQuery<unknown>) =>
    data && !hasNextPage ? format.number(joinPages(data).length) : '…'

  const counts = {
    playlists: writeCount(playlists),
    liked: writeCount(liked),
    mine: writeCount(mine),
  }

  const contents = {
    playlists: <LibraryPlaylists query={playlists} />,
    liked: <LikedSongs query={liked} />,
    mine: <MySongs query={mine} />,
  }

  return (
    <Tabs
      label={text('views')}
      tabs={views.map((value) => ({
        value,
        label: text(`tabs.${value}`, { count: counts[value] }),
        content: contents[value],
      }))}
      value={view}
      onChange={setView}
    />
  )
}
