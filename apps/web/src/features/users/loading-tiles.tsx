import { useTranslations } from 'next-intl'

import styles from './tiles.module.css'

const count = 16

export function LoadingTiles() {
  const text = useTranslations('shared')

  return (
    <div className={styles.tiles} role="status" aria-label={text('loading')}>
      {Array.from({ length: count }, (_, place) => (
        <div key={place} className={styles.blank} />
      ))}
    </div>
  )
}
