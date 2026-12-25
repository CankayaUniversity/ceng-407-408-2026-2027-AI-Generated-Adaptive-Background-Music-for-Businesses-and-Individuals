import { AdjustmentsHorizontalIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { ErrorState } from '@/components/error-state'
import { useMoodWords } from '@/lib/use-mood-words'

import { MoodChoice } from './mood-choice'
import styles from './song-wishes.module.css'
import { SoundChoices } from './sound-choices'
import { StartingMoods } from './starting-moods'
import { useSongLimits } from './use-song-limits'
import type { WishesForm } from './use-wishes'
import { WishStep } from './wish-step'

type SongWishesProps = {
  form: WishesForm
  isWaiting: boolean
  onPlan: () => void
}

export function SongWishes({ form, isWaiting, onPlan }: SongWishesProps) {
  const text = useTranslations('create')
  const { moods, rooms, wishes, isUnknown, change } = form
  const words = useMoodWords(wishes.mood).map(({ word }) => word)
  const limits = useSongLimits()

  return (
    <Card title={text('options')} icon={<AdjustmentsHorizontalIcon aria-hidden="true" />}>
      <WishStep number={1} title={text('steps.start')}>
        {moods.isError && <ErrorState problem={moods.error} onRetry={() => void moods.refetch()} />}

        <StartingMoods mood={wishes.mood} rooms={rooms} onChoose={change} />
      </WishStep>

      <WishStep number={2} title={text('steps.tune')}>
        <MoodChoice form={form} />
      </WishStep>

      <WishStep number={3} title={text('steps.sound')}>
        <SoundChoices hasVocals={wishes.hasVocals} length={wishes.length} onChange={change} />
      </WishStep>

      <p className={styles.summary}>
        {[...words, text('minutes', { count: wishes.length })].join(' · ')}
      </p>

      <Button
        look="primary"
        isWide
        disabled={isWaiting || isUnknown || limits.isUsedUp}
        onClick={onPlan}
      >
        <SparklesIcon aria-hidden="true" />

        {text('plan')}
      </Button>

      {limits.query.isError ? (
        <ErrorState problem={limits.query.error} onRetry={() => void limits.query.refetch()} />
      ) : (
        <p className={styles.limits}>{limits.message}</p>
      )}
    </Card>
  )
}
