import { useTranslations } from 'next-intl'

import styles from './loading.module.css'

export function LoadingCards({ count = 4 }: { count?: number }) {
  const text = useTranslations('shared')

  return (
    <div className={styles.cards} role="status" aria-label={text('loading')}>
      {Array.from({ length: count }, (_, place) => (
        <div key={place} className={styles.card}>
          <div className={styles.picture} />

          <div className={styles.title} />

          <div className={styles.details} />
        </div>
      ))}
    </div>
  )
}
