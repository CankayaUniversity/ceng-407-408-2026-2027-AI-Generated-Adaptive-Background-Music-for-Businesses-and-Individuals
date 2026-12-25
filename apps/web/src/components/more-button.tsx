'use client'

import { useTranslations } from 'next-intl'

import type { ListQuery } from '@/lib/api/pages'

import { Button } from './button'
import { ErrorState } from './error-state'
import styles from './more-button.module.css'

type MoreButtonProps = {
  query: ListQuery<unknown>
}

export function MoreButton({ query }: MoreButtonProps) {
  const text = useTranslations('shared')
  const showMore = () => void query.fetchNextPage()

  if (query.isFetchNextPageError) {
    return <ErrorState problem={query.error} onRetry={showMore} />
  }

  if (!query.hasNextPage) {
    return null
  }

  return (
    <div className={styles.more}>
      <Button disabled={query.isFetchingNextPage} onClick={showMore}>
        {text(query.isFetchingNextPage ? 'loading' : 'more')}
      </Button>
    </div>
  )
}
