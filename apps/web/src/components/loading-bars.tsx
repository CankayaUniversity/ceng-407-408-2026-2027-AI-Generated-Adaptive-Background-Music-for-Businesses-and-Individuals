import { useTranslations } from 'next-intl'

import { moodAxes } from '@/lib/mood'

import styles from './loading.module.css'

export function LoadingBars() {
  const text = useTranslations('shared')

  return (
    <div className={styles.bars} role="status" aria-label={text('loading')}>
      {moodAxes.map((axis) => (
        <div key={axis} className={styles.texts}>
          <div className={styles.details} />

          <div className={styles.bar} />
        </div>
      ))}
    </div>
  )
}
