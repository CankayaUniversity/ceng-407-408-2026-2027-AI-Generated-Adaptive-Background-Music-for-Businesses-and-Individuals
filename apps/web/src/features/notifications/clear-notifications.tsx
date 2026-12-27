import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { keepLaterNews, type News } from './keep-later-news'

type ClearNotificationsProps = {
  newest: Schema<'Notification'>
  onClear: () => void
}

export function ClearNotifications({ newest, onClear }: ClearNotificationsProps) {
  const text = useTranslations('notifications')
  const { showMessage, showProblem } = useMessages()
  const queryClient = useQueryClient()
  const { queryKey } = api.queryOptions('get', '/api/notifications', {})

  const clearing = api.useMutation('delete', '/api/notifications', {
    onSuccess: (_answer, { params }) => {
      queryClient.setQueryData<News>(
        queryKey,
        (news) => news && keepLaterNews(news, params.query.until),
      )

      onClear()
      showMessage(text('cleared'))
    },
    onError: showProblem,
  })

  return (
    <Button
      look="quiet"
      disabled={clearing.isPending}
      onClick={() => clearing.mutate({ params: { query: { until: newest.created_at } } })}
    >
      {text('clear')}
    </Button>
  )
}
