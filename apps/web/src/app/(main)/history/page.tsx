import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('history')

export default function HistoryPage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader title={text('pages.history')} description={text('history.description')} />

      <Card title={text('history.played')}>
        <p>{text('history.empty')}</p>
      </Card>
    </>
  )
}
