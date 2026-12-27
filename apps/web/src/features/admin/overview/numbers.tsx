import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { TwoColumns } from '@/components/two-columns'
import type { Schema } from '@/lib/api/schema-type'

import { useAdminAddress } from '../navigation/use-admin-address'

import { DayChart } from './day-chart'
import { DayTable } from './day-table'
import { isQuiet, measures, readDays } from './measures'
import styles from './numbers.module.css'
import { Totals } from './totals'

export function Numbers({ dashboard }: { dashboard: Schema<'Dashboard'> }) {
  const text = useTranslations('admin.overview')
  const writeAddress = useAdminAddress()
  const days = readDays(dashboard.days)

  return (
    <div className={styles.numbers}>
      <Totals dashboard={dashboard} />

      {isQuiet(days) ? (
        <EmptyState look="quiet" title={text('empty')} description={text('emptyDescription')}>
          <ButtonLink href={writeAddress('/services')} look="primary">
            {text('openServices')}
          </ButtonLink>
        </EmptyState>
      ) : (
        <>
          <TwoColumns>
            {measures.map((measure) => (
              <Card key={measure} title={text(measure)}>
                <DayChart days={days} measure={measure} />
              </Card>
            ))}
          </TwoColumns>

          <Card title={text('table')}>
            <DayTable days={days} />
          </Card>
        </>
      )}
    </div>
  )
}
