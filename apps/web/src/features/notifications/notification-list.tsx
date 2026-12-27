'use client'

import { BellIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { EmptyState } from '@/components/empty-state'
import { ListCard } from '@/components/list-card'
import { Rows } from '@/components/rows'

import { NotificationRow } from './notification-row'
import { useNotifications } from './use-notifications'

export function NotificationList() {
  const text = useTranslations('notifications')
  const notifications = useNotifications()

  return (
    <ListCard
      title={text('recent')}
      query={notifications}
      empty={
        <EmptyState
          icon={<BellIcon aria-hidden="true" />}
          title={text('empty')}
          description={text('emptyDescription')}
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
  )
}
