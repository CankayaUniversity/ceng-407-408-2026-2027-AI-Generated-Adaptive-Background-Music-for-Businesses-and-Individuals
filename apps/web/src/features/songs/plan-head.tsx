import { ArrowPathIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { SoftChange } from '@/components/soft-change'
import type { Schema } from '@/lib/api/schema-type'

import { FirstSong } from './first-song'
import styles from './plan-head.module.css'
import { findStage } from './song-stage'
import { useFirstSong } from './use-first-song'

type PlanHeadProps = {
  songs: readonly Schema<'PlannedSong'>[]
  onPlanAgain: () => void
}

export function PlanHead({ songs, onPlanAgain }: PlanHeadProps) {
  const text = useTranslations('plan')
  const stages = songs.map((song) => findStage(song).name)
  const ready = stages.filter((name) => name === 'ready').length
  const isFirstSong = useFirstSong(ready)
  const isMaking = stages.some((name) => name === 'waiting' || name === 'working')

  return (
    <div className={styles.head}>
      <div className={styles.notes} role="status">
        <SoftChange name={isFirstSong ? 'first song' : 'songs'}>
          {isFirstSong ? <FirstSong /> : <p>{text('ready', { ready, count: songs.length })}</p>}
        </SoftChange>

        {isMaking && <p>{text('goesOn')}</p>}
      </div>

      <Button look="quiet" onClick={onPlanAgain}>
        <ArrowPathIcon aria-hidden="true" />

        {text('again')}
      </Button>
    </div>
  )
}
