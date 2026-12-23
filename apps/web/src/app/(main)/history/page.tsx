import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('history')

export default function HistoryPage() {
  const text = useTranslations('history')

  return (
    <>
      <PageHeader title={text('title')} description={text('description')} />

      <Card title={text('played')}>
        <p>{text('empty')}</p>
      </Card>
    </>
  )
}
