import { createAdminTitle } from '@/features/admin/create-admin-title'
import { Overview } from '@/features/admin/overview/overview'
import { requireAdmin } from '@/lib/session/me'

export const generateMetadata = () => createAdminTitle('overview')

export default async function OverviewPage() {
  await requireAdmin()

  return <Overview />
}
