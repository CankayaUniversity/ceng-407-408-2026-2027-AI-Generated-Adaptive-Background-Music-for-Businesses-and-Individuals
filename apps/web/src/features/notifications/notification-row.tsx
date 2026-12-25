import Link from 'next/link'
import { useTranslations } from 'next-intl'

import type { Schema } from '@/lib/api/schema-type'
import { useTimeTexts } from '@/lib/use-time-texts'

import styles from './notification-row.module.css'
import { useNews } from './use-news'

export function NotificationRow({ notification }: { notification: Schema<'Notification'> }) {
  const text = useTranslations('notifications')
  const { writeMoment } = useTimeTexts()
  const { words, address } = useNews()(notification)

  return (
    <li>
      <Link className={styles.row} href={address}>
        <span className={styles.texts}>
          <span className={styles.words}>{words}</span>

          <time className={styles.time} dateTime={notification.created_at}>
            {writeMoment(notification.created_at)}
          </time>
        </span>

        {!notification.is_read && <span className={styles.badge}>{text('new')}</span>}
      </Link>
    </li>
  )
}
