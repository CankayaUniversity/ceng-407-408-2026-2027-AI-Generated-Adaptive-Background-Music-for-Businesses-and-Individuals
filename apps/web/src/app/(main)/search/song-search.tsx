'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Card } from '@/components/card'
import { SongList } from '@/features/player/song-list'
import { songNames } from '@/features/player/songs'
import { SearchBox } from '@/features/search/search-box'

export function SongSearch() {
  const text = useTranslations()
  const [query, setQuery] = useState('')
  const wanted = query.trim().toLocaleLowerCase()

  const found = songNames.filter((song) =>
    text(`player.songs.${song}`).toLocaleLowerCase().includes(wanted),
  )

  return (
    <>
      <SearchBox value={query} onChange={setQuery} />

      {wanted !== '' && (
        <Card title={text('search.songs')}>
          {found.length === 0 ? <p>{text('search.nothing')}</p> : <SongList songs={found} />}
        </Card>
      )}
    </>
  )
}
