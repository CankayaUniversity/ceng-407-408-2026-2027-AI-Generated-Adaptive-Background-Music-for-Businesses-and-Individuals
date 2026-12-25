import { useLocale, useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { Card } from '@/components/card'
import { MoreButton } from '@/components/more-button'
import { QueryContent } from '@/components/query-content'
import { joinPages, type ListQuery } from '@/lib/api/pages'

import { arrange, type Named, type Sort } from './arrange'
import { ListTools } from './list-tools'

type LibraryListProps<Item> = {
  title: string
  query: ListQuery<Item>
  loading: ReactNode
  empty: ReactNode
  readNames: (item: Item) => Named
  children: (items: Item[]) => ReactNode
}

export function LibraryList<Item>({
  title,
  query,
  loading,
  empty,
  readNames,
  children,
}: LibraryListProps<Item>) {
  const text = useTranslations('shared')
  const language = useLocale()
  const [words, setWords] = useState('')
  const [sort, setSort] = useState<Sort>('newest')

  const showItems = (items: Item[]) => {
    const shown = arrange(items, { words, sort, language, readNames })

    return shown.length === 0 && !query.hasNextPage ? (
      <p role="status">{text('nothingFound', { words: words.trim() })}</p>
    ) : (
      children(shown)
    )
  }

  if (query.data && !query.hasNextPage && joinPages(query.data).length === 0) {
    return empty
  }

  return (
    <Card title={title}>
      <div>
        {(query.data || !query.isError) && (
          <ListTools words={words} onSearch={setWords} sort={sort} onSort={setSort} />
        )}

        <QueryContent query={query} loading={loading}>
          {(data) => showItems(joinPages(data))}
        </QueryContent>

        {query.isFetchNextPageError && <MoreButton query={query} />}
      </div>
    </Card>
  )
}
