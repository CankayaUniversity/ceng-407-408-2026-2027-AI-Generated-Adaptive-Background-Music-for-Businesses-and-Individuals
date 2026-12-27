import { ClockIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { IconButton } from '@/components/icon-button'
import { Rows } from '@/components/rows'
import { forgetSearch, forgetSearches, useRecentSearches } from '@/lib/recent-searches'

import styles from './recent-searches.module.css'

export function RecentSearches({ onSearch }: { onSearch: (words: string) => void }) {
  const text = useTranslations('search')
  const searches = useRecentSearches()

  if (searches.length === 0) {
    return (
      <EmptyState look="quiet" title={text('example')} description={text('start.description')} />
    )
  }

  return (
    <Card title={text('recent')}>
      <div className={styles.recent}>
        <Rows>
          {searches.map((words) => (
            <li key={words} className={styles.row}>
              <button
                type="button"
                data-recent=""
                className={styles.search}
                onClick={() => onSearch(words)}
              >
                <ClockIcon aria-hidden="true" />

                <span>{words}</span>
              </button>

              <IconButton
                label={text('forget', { words })}
                Icon={XMarkIcon}
                onClick={() => forgetSearch(words)}
              />
            </li>
          ))}
        </Rows>

        <Button onClick={forgetSearches}>{text('forgetAll')}</Button>
      </div>
    </Card>
  )
}
