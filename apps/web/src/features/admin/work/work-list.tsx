'use client'

import { useTranslations } from 'next-intl'

import { PageHeader } from '@/components/page-header'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'

import { RecordList } from '../parts/record-list'

import { WorkRecord } from './work-record'

export function WorkList() {
  const text = useTranslations('admin')
  const work = api.useInfiniteQuery('get', '/api/admin/work', {}, pageByPage)

  return (
    <>
      <PageHeader title={text('pages.work')} description={text('work.description')} />

      <RecordList
        label={text('pages.work')}
        empty={{ title: text('work.empty'), description: text('work.emptyDescription') }}
        query={work}
      >
        {(entry) => <WorkRecord key={entry.id} entry={entry} />}
      </RecordList>
    </>
  )
}
