import type { ReactNode } from 'react'

import { EmptyState } from '@/components/empty-state'
import { ListCard } from '@/components/list-card'
import { Rows } from '@/components/rows'
import type { ListQuery } from '@/lib/api/pages'

type RecordListProps<Item> = {
  label: string
  empty: { title: string; description: string }
  query: ListQuery<Item>
  children: (item: Item) => ReactNode
}

export function RecordList<Item>({ label, empty, query, children }: RecordListProps<Item>) {
  return (
    <ListCard query={query} empty={<EmptyState look="quiet" {...empty} />}>
      {(items) => <Rows label={label}>{items.map(children)}</Rows>}
    </ListCard>
  )
}
