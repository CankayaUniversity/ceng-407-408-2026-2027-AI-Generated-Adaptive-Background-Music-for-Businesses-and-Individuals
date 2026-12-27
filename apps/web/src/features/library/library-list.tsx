import { useLocale, useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { EmptyState } from '@/components/empty-state'
import { MoreButton } from '@/components/more-button'
import { QueryContent } from '@/components/query-content'
import { joinPages, type ListQuery } from '@/lib/api/pages'
import { useAllPages } from '@/lib/api/use-all-pages'

import { arrange, type Named, type Sort } from './arrange'
import styles from './library-list.module.css'
import { ListTools } from './list-tools'

type LibraryListProps<Item> = {
  query: ListQuery<Item> & Parameters<typeof useAllPages>[0]
  loading: ReactNode
  empty: ReactNode
  readNames: (item: Item) => Named
  children: (items: Item[]) => ReactNode
}

export function LibraryList<Item>({
  query,
  loading,
  empty,
  readNames,
  children,
}: LibraryListProps<Item>) {
  const text = useTranslations()
  const language = useLocale()
  const [words, setWords] = useState('')
  const [sort, setSort] = useState<Sort>('newest')

  useAllPages(query)

  const showItems = (items: Item[]) => {
    const shown = arrange(items, { words, sort, language, readNames })

    if (shown.length > 0) {
      return children(shown)
    }

    if (query.hasNextPage) {
      return query.isFetchNextPageError ? null : loading
    }

    return (
      <div role="status" className={styles.missing}>
        <EmptyState
          title={text('shared.nothingFound', { words: words.trim() })}
          description={text('search.nothing.description')}
          look="quiet"
        />
      </div>
    )
  }

  if (query.data && !query.hasNextPage && query.data.pages.every(({ items }) => !items.length)) {
    return empty
  }

  return (
    <div>
      {(query.data || !query.isError) && (
        <ListTools words={words} onSearch={setWords} sort={sort} onSort={setSort} />
      )}

      <QueryContent query={query} loading={loading}>
        {(data) => showItems(joinPages(data))}
      </QueryContent>

      {query.isFetchNextPageError && <MoreButton query={query} />}
    </div>
  )
}
