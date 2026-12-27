import { useTranslations } from 'next-intl'

import { SoftChange } from '@/components/soft-change'

import { FirstSong } from './first-song'
import styles from './plan-news.module.css'
import type { SongStage } from './song-stage'
import { useFirstSong } from './use-first-song'

export function PlanNews({ stages }: { stages: readonly SongStage['name'][] }) {
  const text = useTranslations('plan')
  const isFirstSong = useFirstSong(stages.filter((name) => name === 'ready').length)
  const isMaking = stages.some((name) => name === 'waiting' || name === 'working')

  function showNews() {
    if (isFirstSong) {
      return <FirstSong />
    }

    return isMaking && <p>{text('goesOn')}</p>
  }

  return (
    <div className={styles.news} role="status">
      <SoftChange name={isFirstSong ? 'first song' : isMaking ? 'making' : 'nothing'}>
        {showNews()}
      </SoftChange>
    </div>
  )
}
