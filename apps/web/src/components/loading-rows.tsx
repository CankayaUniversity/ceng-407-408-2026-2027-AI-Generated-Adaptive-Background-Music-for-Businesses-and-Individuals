import { useTranslations } from 'next-intl'

import styles from './loading.module.css'

export function LoadingRows({ count = 4 }: { count?: number }) {
  const text = useTranslations('shared')

  return (
    <div className={styles.rows} role="status" aria-label={text('loading')}>
      {Array.from({ length: count }, (_, place) => (
        <div key={place} className={styles.row}>
          <div className={styles.picture} />

          <div className={styles.texts}>
            <div className={styles.title} />

            <div className={styles.details} />
          </div>
        </div>
      ))}
    </div>
  )
}
