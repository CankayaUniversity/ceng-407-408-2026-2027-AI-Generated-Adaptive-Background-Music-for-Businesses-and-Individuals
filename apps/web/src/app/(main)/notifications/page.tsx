import { NotificationsView } from '@/features/notifications/notifications-view'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('notifications')

export default async function NotificationsPage() {
  await requireMe()

  return <NotificationsView />
}
