import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { MoodCover } from '@/components/mood-cover'
import type { Schema } from '@/lib/api/schema-type'
import { readSound } from '@/lib/song-sound'

import styles from './plan-head.module.css'
import { usePlanName } from './use-plan-name'

type PlanHeadProps = {
  plan: Schema<'Plan'>
  count: number
  onChange: () => void
}

export function PlanHead({ plan, count, onChange }: PlanHeadProps) {
  const text = useTranslations('plan')

  return (
    <header className={styles.head}>
      <div className={styles.cover}>
        <MoodCover id={plan.id} mood={plan} />
      </div>

      <div className={styles.texts}>
        <h2 className={styles.name}>{usePlanName(plan)}</h2>

        <p className={styles.details}>
          {text('details', { count, minutes: readSound(plan).length })}
        </p>
      </div>

      <Button look="quiet" onClick={onChange}>
        {text('change')}
      </Button>
    </header>
  )
}
