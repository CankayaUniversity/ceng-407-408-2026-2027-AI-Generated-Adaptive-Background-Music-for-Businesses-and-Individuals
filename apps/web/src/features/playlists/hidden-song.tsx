import { NoSymbolIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import styles from './chosen-song.module.css'

export function HiddenSong() {
  const text = useTranslations('playlist')

  return (
    <div className={styles.song}>
      <span className={styles.noCover}>
        <NoSymbolIcon aria-hidden="true" />
      </span>

      <span className={styles.hidden}>
        <span className={styles.name}>{text('hiddenSong')}</span>

        <span className={styles.reason}>{text('hiddenDescription')}</span>
      </span>
    </div>
  )
}
