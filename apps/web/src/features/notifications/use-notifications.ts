import { useEffect } from 'react'

import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'
import { useUnreadCount } from '@/lib/use-unread-count'

export function useNotifications() {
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

  return notifications
}
