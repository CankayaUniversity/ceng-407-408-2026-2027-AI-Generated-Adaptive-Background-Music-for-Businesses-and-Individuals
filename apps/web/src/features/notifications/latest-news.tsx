import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'

import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'
import { Rows } from '@/components/rows'

import { ClearNotifications } from './clear-notifications'
import styles from './latest-news.module.css'
import { NotificationRow } from './notification-row'
import { useNotifications } from './use-notifications'

const shownAtOnce = 6

export function LatestNews({ onClose }: { onClose: () => void }) {
  const text = useTranslations()
  const { query, notifications } = useNotifications()
  const [newest] = notifications
  const list = useRef<HTMLDivElement>(null)

  return (
    <div className={styles.news}>
      <header className={styles.header}>
        <h2 className={styles.title}>{text('pages.notifications')}</h2>

        <div className={styles.actions}>
          {newest && <ClearNotifications newest={newest} onClear={() => list.current?.focus()} />}

          <Link className={styles.all} href="/notifications" onClick={onClose}>
            {text('navigation.seeAll')}
          </Link>
        </div>
      </header>

      <div ref={list} className={styles.list} tabIndex={-1}>
        <QueryContent query={query} loading={<LoadingRows count={3} />}>
          {() =>
            newest ? (
              <Rows label={text('notifications.recent')}>
                {notifications.slice(0, shownAtOnce).map((notification) => (
                  <NotificationRow key={notification.id} notification={notification} />
                ))}
              </Rows>
            ) : (
              <p className={styles.empty}>{text('notifications.empty')}</p>
            )
          }
        </QueryContent>
      </div>
    </div>
  )
}
