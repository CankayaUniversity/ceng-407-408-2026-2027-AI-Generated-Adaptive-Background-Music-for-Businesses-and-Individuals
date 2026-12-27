import { SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { ErrorState } from '@/components/error-state'
import { MainAction } from '@/components/main-action'
import { StepCard } from '@/components/step-card'

import { LimitNote } from './limit-note'
import { MoodTiles } from './mood-tiles'
import styles from './song-wishes.module.css'
import { useSongLimits } from './use-song-limits'
import type { WishesForm } from './use-wishes'
import { WishOptions } from './wish-options'

type SongWishesProps = {
  form: WishesForm
  onPlan: () => void
}

export function SongWishes({ form, onPlan }: SongWishesProps) {
  const text = useTranslations('create')
  const { moods, isUnknown } = form
  const limits = useSongLimits()

  return (
    <StepCard>
      <h2 className={styles.question}>{text('question')}</h2>

      {moods.isError && <ErrorState problem={moods.error} onRetry={() => void moods.refetch()} />}

      <MoodTiles form={form} />

      <MainAction>
        <Button look="primary" disabled={isUnknown || limits.isUsedUp} onClick={onPlan}>
          <SparklesIcon aria-hidden="true" />

          {text('plan')}
        </Button>

        <WishOptions form={form} />
      </MainAction>

      {limits.query.isError ? (
        <ErrorState problem={limits.query.error} onRetry={() => void limits.query.refetch()} />
      ) : (
        <LimitNote>{limits.message}</LimitNote>
      )}
    </StepCard>
  )
}
