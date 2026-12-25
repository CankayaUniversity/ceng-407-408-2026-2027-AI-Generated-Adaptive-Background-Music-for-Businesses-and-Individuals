import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { settingsAddress } from '@/lib/addresses'

import styles from './history-view.module.css'

export function HistoryHint() {
  const text = useTranslations('history')

  return (
    <div className={styles.hint}>
      <p>{text('off')}</p>

      <ButtonLink href={settingsAddress}>{text('openSettings')}</ButtonLink>
    </div>
  )
}
