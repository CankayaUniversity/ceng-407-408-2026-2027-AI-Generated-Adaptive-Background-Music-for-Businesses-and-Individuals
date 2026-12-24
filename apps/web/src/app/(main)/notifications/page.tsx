import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('notifications')

export default function NotificationsPage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader
        title={text('pages.notifications')}
        description={text('notifications.description')}
      />

      <Card title={text('notifications.recent')}>
        <p>{text('notifications.empty')}</p>
      </Card>
    </>
  )
}
