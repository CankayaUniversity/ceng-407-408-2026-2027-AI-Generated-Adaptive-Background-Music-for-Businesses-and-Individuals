import { useTranslations } from 'next-intl'

import styles from './loading-page.module.css'
import { LoadingRows } from './loading-rows'

export function LoadingPage() {
  const text = useTranslations('shared')

  return (
    <>
      <div className={styles.header} data-loading role="status" aria-label={text('loading')}>
        <div className={styles.picture} />

        <div className={styles.texts}>
          <div className={styles.title} />

          <div className={styles.details} />
        </div>
      </div>

      <div className={styles.card} data-loading>
        <LoadingRows />
      </div>
    </>
  )
}
