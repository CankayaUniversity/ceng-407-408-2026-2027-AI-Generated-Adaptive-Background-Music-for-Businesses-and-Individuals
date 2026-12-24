'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Card } from '@/components/card'

import styles from './explore-songs.module.css'
import { SongList } from './song-list'
import { genres, songGenres, songNames, type Genre } from './songs'

const filters = ['all', ...genres] as const

export function ExploreSongs() {
  const text = useTranslations()
  const [filter, setFilter] = useState<Genre | 'all'>('all')
  const songs = songNames.filter((song) => filter === 'all' || songGenres[song] === filter)

  return (
    <>
      <div className={styles.filters} role="group" aria-label={text('player.genresLabel')}>
        {filters.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === filter}
            onClick={() => setFilter(name)}
          >
            {text(`player.genres.${name}`)}
          </button>
        ))}
      </div>

      <Card title={text('explore.popular')} description={text('player.samplesNote')}>
        <SongList songs={songs} />
      </Card>
    </>
  )
}
