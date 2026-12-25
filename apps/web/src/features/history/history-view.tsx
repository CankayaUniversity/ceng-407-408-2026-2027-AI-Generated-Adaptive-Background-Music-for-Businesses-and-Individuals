'use client'

import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { LoadingRows } from '@/components/loading-rows'
import { MoreButton } from '@/components/more-button'
import { PageHeader } from '@/components/page-header'
import { QueryContent } from '@/components/query-content'
import { useMe } from '@/lib/session/session-provider'

import { ClearHistory } from './clear-history'
import { HistoryDays } from './history-days'
import { HistoryHint } from './history-hint'
import { useHistory } from './use-history'

export function HistoryView() {
  const text = useTranslations()
  const { query, plays, clear } = useHistory()
  const isOff = useMe()?.preferences.keeps_history === false

  return (
    <>
      <PageHeader title={text('pages.history')} description={text('history.description')}>
        {plays.length > 0 && <ClearHistory onClear={clear} />}
      </PageHeader>

      {isOff && <HistoryHint />}

      <div>
        <QueryContent
          query={query}
          loading={
            <Card title={text('history.today')}>
              <LoadingRows />
            </Card>
          }
        >
          {() =>
            plays.length > 0 ? (
              <HistoryDays plays={plays} />
            ) : (
              <EmptyState
                title={text('history.empty.title')}
                description={text('history.empty.description')}
              >
                <ButtonLink href="/explore">{text('pages.explore')}</ButtonLink>
              </EmptyState>
            )
          }
        </QueryContent>

        {plays.length > 0 && <MoreButton query={query} />}
      </div>
    </>
  )
}
