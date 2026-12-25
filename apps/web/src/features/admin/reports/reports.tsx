'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { FilterChips } from '@/components/filter-chips'
import { PageHeader } from '@/components/page-header'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'

import { RecordList } from '../parts/record-list'

import { ReportRecord } from './report-record'

const filters = ['open', 'decided'] as const

type Filter = (typeof filters)[number]

export function Reports() {
  const text = useTranslations('admin')
  const [filter, setFilter] = useState<Filter>('open')
  const isOpen = filter === 'open'

  const reports = api.useInfiniteQuery(
    'get',
    '/api/reports',
    { params: { query: { is_open: isOpen } } },
    pageByPage,
  )

  return (
    <>
      <PageHeader title={text('pages.reports')} description={text('reports.description')} />

      <FilterChips
        label={text('reports.filter')}
        choices={filters.map((value) => ({ value, label: text(`reports.${value}`) }))}
        value={filter}
        onChange={setFilter}
      />

      <RecordList
        label={text('pages.reports')}
        empty={{
          title: text(isOpen ? 'reports.emptyOpen' : 'reports.emptyDecided'),
          description: text(
            isOpen ? 'reports.emptyDescription' : 'reports.emptyDecidedDescription',
          ),
        }}
        query={reports}
      >
        {(report) => <ReportRecord key={report.id} report={report} />}
      </RecordList>
    </>
  )
}
