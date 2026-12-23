import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('notifications')

export default function NotificationsPage() {
  const text = useTranslations('notifications')

  return (
    <>
      <PageHeader title={text('title')} description={text('description')} />

      <Card title={text('recent')}>
        <p>{text('empty')}</p>
      </Card>
    </>
  )
}
