'use client'

import { BellIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'

import { EmptyState } from '@/components/empty-state'
import { ListCard } from '@/components/list-card'
import { PageHeader } from '@/components/page-header'
import { Rows } from '@/components/rows'

import { ClearNotifications } from './clear-notifications'
import { NotificationRow } from './notification-row'
import { useNotifications } from './use-notifications'

export function NotificationsView() {
  const text = useTranslations()
  const { query, notifications } = useNotifications()
  const [newest] = notifications
  const list = useRef<HTMLDivElement>(null)

  return (
    <>
      <PageHeader
        title={text('pages.notifications')}
        description={text('notifications.description')}
      >
        {newest && <ClearNotifications newest={newest} onClear={() => list.current?.focus()} />}
      </PageHeader>

      <div ref={list} tabIndex={-1}>
        <ListCard
          title={text('notifications.recent')}
          query={query}
          empty={
            <EmptyState
              icon={<BellIcon aria-hidden="true" />}
              title={text('notifications.empty')}
              description={text('notifications.emptyDescription')}
            />
          }
        >
          {(items) => (
            <Rows>
              {items.map((notification) => (
                <NotificationRow key={notification.id} notification={notification} />
              ))}
            </Rows>
          )}
        </ListCard>
      </div>
    </>
  )
}
