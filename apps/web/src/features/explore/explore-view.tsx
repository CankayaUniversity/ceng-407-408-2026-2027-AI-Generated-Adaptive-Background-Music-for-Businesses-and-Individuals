'use client'

import { useState } from 'react'

import { LoadingCards } from '@/components/loading-cards'
import { QueryContent } from '@/components/query-content'
import { api } from '@/lib/api/browser'
import { genres } from '@/lib/choices'
import { useAddressChoice } from '@/lib/use-address-choice'

import { ExploreControls } from './explore-controls'
import { ExploreResults } from './explore-results'
import styles from './explore-view.module.css'
import type { Order } from './selection'

const choices = ['all', ...genres] as const

export function ExploreView() {
  const [genre, setGenre] = useAddressChoice('genre', choices, 'all')
  const [words, setWords] = useState('')
  const [order, setOrder] = useState<Order>('ranked')

  const explore = api.useQuery('get', '/api/explore', {
    params: { query: genre === 'all' ? {} : { genre } },
  })

  function reset() {
    setWords('')
    setOrder('ranked')
    setGenre('all')
  }

  return (
    <div className={styles.explore}>
      <ExploreControls
        words={words}
        genre={genre}
        order={order}
        onSearch={setWords}
        onGenre={setGenre}
        onOrder={setOrder}
        onReset={reset}
      />

      <QueryContent query={explore} loading={<LoadingCards count={6} />}>
        {(selection) => (
          <ExploreResults selection={selection} words={words.trim()} genre={genre} order={order} />
        )}
      </QueryContent>
    </div>
  )
}
