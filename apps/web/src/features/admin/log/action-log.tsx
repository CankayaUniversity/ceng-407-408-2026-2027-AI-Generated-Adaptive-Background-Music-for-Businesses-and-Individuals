'use client'

import { useMessages, useTranslations } from 'next-intl'

import { PageHeader } from '@/components/page-header'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'

import { RecordRow } from '../parts/record-row'
import { RecordList } from '../parts/record-list'
import { readName } from '../read-name'
import { useAdminFormats } from '../use-admin-formats'

import { findTarget } from './find-target'

export function ActionLog() {
  const text = useTranslations('admin')
  const { log: logTexts, setup } = useMessages().admin
  const { writeMoment } = useAdminFormats()
  const log = api.useInfiniteQuery('get', '/api/admin/audit', {}, pageByPage)

  return (
    <>
      <PageHeader title={text('pages.log')} description={text('log.description')} />

      <section aria-label={text('pages.log')} tabIndex={0}>
        <RecordList
          label={text('pages.log')}
          empty={{ title: text('log.empty'), description: text('log.emptyDescription') }}
          query={log}
        >
          {(entry) => {
            const target = findTarget(entry, setup.steps)

            return (
              <RecordRow
                key={entry.id}
                title={readName(logTexts.actions, entry.action)}
                details={[
                  writeMoment(entry.made_at),
                  text('log.by', { name: `@${entry.admin}` }),
                  target && text('log.target', { target }),
                ]}
              />
            )
          }}
        </RecordList>
      </section>
    </>
  )
}
