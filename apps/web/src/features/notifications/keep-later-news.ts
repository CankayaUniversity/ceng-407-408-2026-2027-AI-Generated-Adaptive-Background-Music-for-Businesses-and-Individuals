import type { InfiniteData } from '@tanstack/react-query'

import { joinPages } from '@/lib/api/pages'
import type { Schema } from '@/lib/api/schema-type'

export type News = InfiniteData<Schema<'Page_Notification_'>>

export function keepLaterNews(news: News, until: string): News {
  const items = joinPages(news)
  const place = items.findIndex((notification) => notification.created_at === until)

  if (place === -1) {
    return news
  }

  return { pages: [{ items: items.slice(0, place), next: null }], pageParams: [null] }
}
