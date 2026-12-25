'use client'

import type { ReactNode } from 'react'

import { joinPages, type ListQuery } from '@/lib/api/pages'

import { Card } from './card'
import { LoadingCard } from './loading-card'
import { MoreButton } from './more-button'
import { PlainCard } from './plain-card'
import { QueryContent } from './query-content'
import { Stack } from './stack'

type ListCardProps<Item> = {
  title?: string
  query: ListQuery<Item>
  empty: ReactNode
  children: (items: Item[]) => ReactNode
}

export function ListCard<Item>({ title, query, empty, children }: ListCardProps<Item>) {
  return (
    <QueryContent query={query} loading={<LoadingCard />}>
      {(data) => {
        const items = joinPages(data)

        if (items.length === 0) {
          return empty
        }

        return (
          <Stack>
            {title === undefined ? (
              <PlainCard>{children(items)}</PlainCard>
            ) : (
              <Card title={title}>{children(items)}</Card>
            )}

            <MoreButton query={query} />
          </Stack>
        )
      }}
    </QueryContent>
  )
}
