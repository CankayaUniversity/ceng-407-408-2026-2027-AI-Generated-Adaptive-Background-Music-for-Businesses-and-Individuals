'use client'

import { useTranslations } from 'next-intl'

import { MovingBell } from '@/components/moving-icon/action-icons'
import { PopoverPanel } from '@/components/popover-panel'
import { useUnreadCount } from '@/lib/use-unread-count'

import { LatestNews } from './latest-news'
import styles from './news-button.module.css'
import { UnreadBadge } from './unread-badge'

export function NewsButton() {
  const text = useTranslations('pages')
  const news = useTranslations('notifications')
  const unread = useUnreadCount()
  const title = text('notifications')
  const label = unread > 0 ? `${title}, ${news('unread', { count: unread })}` : title

  return (
    <PopoverPanel
      title={title}
      trigger={
        <button
          type="button"
          className={styles.button}
          aria-label={label}
          data-unread={unread > 0 || undefined}
        >
          <MovingBell />

          <UnreadBadge count={unread} />
        </button>
      }
    >
      {(close) => <LatestNews onClose={close} />}
    </PopoverPanel>
  )
}
