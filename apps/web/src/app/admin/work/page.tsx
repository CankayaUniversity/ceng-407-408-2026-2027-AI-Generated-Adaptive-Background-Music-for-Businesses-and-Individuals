import { createAdminTitle } from '@/features/admin/create-admin-title'
import { WorkList } from '@/features/admin/work/work-list'
import { requireAdmin } from '@/lib/session/me'

export const generateMetadata = () => createAdminTitle('work')

export default async function WorkListPage() {
  await requireAdmin()

  return <WorkList />
}
