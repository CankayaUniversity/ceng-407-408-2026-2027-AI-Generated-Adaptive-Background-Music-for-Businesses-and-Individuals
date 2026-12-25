'use client'

import { keepPreviousData } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { FilterChips } from '@/components/filter-chips'
import { LoadingCards } from '@/components/loading-cards'
import { PageHeader } from '@/components/page-header'
import { QueryContent } from '@/components/query-content'
import { api } from '@/lib/api/browser'

import { Numbers } from './numbers'

const ranges = ['7', '30', '90'] as const

type Range = (typeof ranges)[number]

export function Overview() {
  const text = useTranslations('admin')
  const [range, setRange] = useState<Range>('30')

  const dashboard = api.useQuery(
    'get',
    '/api/admin/dashboard',
    { params: { query: { days: Number(range) } } },
    { placeholderData: keepPreviousData },
  )

  return (
    <>
      <PageHeader title={text('pages.overview')} description={text('overview.description')} />

      <FilterChips
        label={text('overview.range')}
        choices={ranges.map((value) => ({
          value,
          label: text('overview.days', { count: value }),
        }))}
        value={range}
        onChange={setRange}
      />

      <QueryContent query={dashboard} loading={<LoadingCards />}>
        {(numbers) => <Numbers dashboard={numbers} />}
      </QueryContent>
    </>
  )
}
