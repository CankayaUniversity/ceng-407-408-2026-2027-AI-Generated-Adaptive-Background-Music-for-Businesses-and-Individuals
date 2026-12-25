'use client'

import { SignalSlashIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { useIsOnline } from '@/lib/use-is-online'

import styles from './connection-hint.module.css'

export function ConnectionHint() {
  const text = useTranslations('problems')
  const isOnline = useIsOnline()

  return (
    <div className={styles.place} role="status">
      {!isOnline && (
        <p className={styles.hint}>
          <SignalSlashIcon aria-hidden="true" />

          {text('offline')}
        </p>
      )}
    </div>
  )
}
