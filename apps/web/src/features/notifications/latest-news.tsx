import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'
import { Rows } from '@/components/rows'
import { joinPages } from '@/lib/api/pages'

import styles from './latest-news.module.css'
import { NotificationRow } from './notification-row'
import { useNotifications } from './use-notifications'

const shownAtOnce = 6

export function LatestNews({ onClose }: { onClose: () => void }) {
  const text = useTranslations()
  const notifications = useNotifications()

  return (
    <div className={styles.news}>
      <header className={styles.header}>
        <h2 className={styles.title}>{text('pages.notifications')}</h2>

        <Link className={styles.all} href="/notifications" onClick={onClose}>
          {text('navigation.seeAll')}
        </Link>
      </header>

      <div className={styles.list}>
        <QueryContent query={notifications} loading={<LoadingRows count={3} />}>
          {(data) => {
            const items = joinPages(data).slice(0, shownAtOnce)

            return items.length === 0 ? (
              <p className={styles.empty}>{text('notifications.empty')}</p>
            ) : (
              <Rows label={text('notifications.recent')}>
                {items.map((notification) => (
                  <NotificationRow key={notification.id} notification={notification} />
                ))}
              </Rows>
            )
          }}
        </QueryContent>
      </div>
    </div>
  )
}
