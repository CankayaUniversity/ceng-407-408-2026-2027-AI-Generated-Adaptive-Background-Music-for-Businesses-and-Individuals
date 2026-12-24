'use client'

import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Card } from '@/components/card'

import { usePlayer } from './player-provider'
import { SongList } from './song-list'

export function HistoryCard() {
  const text = useTranslations('history')
  const { playlist, change } = usePlayer()
  const { played } = playlist

  return (
    <Card title={text('played')}>
      {played.length === 0 ? <p>{text('empty')}</p> : <SongList songs={played} />}

      {played.length > 0 && (
        <Button look="quiet" onClick={() => change({ type: 'clearHistory' })}>
          {text('clear')}
        </Button>
      )}
    </Card>
  )
}
