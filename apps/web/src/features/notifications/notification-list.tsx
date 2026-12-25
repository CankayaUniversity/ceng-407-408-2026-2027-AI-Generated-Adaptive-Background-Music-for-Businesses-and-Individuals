'use client'

import { BellIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useEffect } from 'react'

import { EmptyState } from '@/components/empty-state'
import { ListCard } from '@/components/list-card'
import { Rows } from '@/components/rows'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'
import { useUnreadCount } from '@/lib/use-unread-count'

import { NotificationRow } from './notification-row'

export function NotificationList() {
  const text = useTranslations('notifications')
  const { showProblem } = useMessages()
  const unread = useUnreadCount()

  const notifications = api.useInfiniteQuery(
    'get',
    '/api/notifications',
    {},
    { ...pageByPage, gcTime: 0 },
  )

  const { refetch } = notifications

  const { mutate: markAsRead } = api.useMutation('post', '/api/notifications/read', {
    onError: showProblem,
  })

  const newestUnread = notifications.data?.pages
    .flatMap(({ items }) => items)
    .find((notification) => !notification.is_read)?.id

  useEffect(() => {
    if (unread > 0) {
      void refetch({ cancelRefetch: false })
    }
  }, [unread, refetch])

  useEffect(() => {
    if (newestUnread) {
      markAsRead({})
    }
  }, [newestUnread, markAsRead])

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
