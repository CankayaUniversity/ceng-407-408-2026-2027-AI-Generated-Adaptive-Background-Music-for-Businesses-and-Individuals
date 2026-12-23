import { MusicalNoteIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import styles from './logo.module.css'

export function Logo() {
  const text = useTranslations('app')

  return (
    <span className={styles.logo}>
      <MusicalNoteIcon className={styles.icon} aria-hidden="true" />

      {text('name')}
    </span>
  )
}
