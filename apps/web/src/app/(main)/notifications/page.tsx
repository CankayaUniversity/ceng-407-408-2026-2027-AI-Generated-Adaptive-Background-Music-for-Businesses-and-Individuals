import { getTranslations } from 'next-intl/server'

import { PageHeader } from '@/components/page-header'
import { NotificationList } from '@/features/notifications/notification-list'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('notifications')

export default async function NotificationsPage() {
  await requireMe()

  const text = await getTranslations()

  return (
    <>
      <PageHeader
        title={text('pages.notifications')}
        description={text('notifications.description')}
      />

      <NotificationList />
    </>
  )
}
