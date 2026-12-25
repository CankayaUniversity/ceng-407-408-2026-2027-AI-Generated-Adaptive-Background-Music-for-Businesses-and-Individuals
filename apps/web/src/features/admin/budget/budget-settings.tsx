'use client'

import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { LoadingRows } from '@/components/loading-rows'
import { PageHeader } from '@/components/page-header'
import { QueryContent } from '@/components/query-content'
import { TwoColumns } from '@/components/two-columns'
import { api } from '@/lib/api/browser'

import { BudgetForm } from './budget-form'
import { BudgetUse } from './budget-use'

export function BudgetSettings() {
  const text = useTranslations('admin')
  const budget = api.useQuery('get', '/api/admin/budget')

  return (
    <>
      <PageHeader title={text('pages.budget')} description={text('budget.description')} />

      <QueryContent query={budget} loading={<LoadingRows count={2} />}>
        {(saved) => (
          <TwoColumns>
            <Card title={text('budget.month')}>
              <BudgetUse budget={saved} />
            </Card>

            <Card title={text('budget.change')}>
              <BudgetForm budget={saved} />
            </Card>
          </TwoColumns>
        )}
      </QueryContent>
    </>
  )
}
