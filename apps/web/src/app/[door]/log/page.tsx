import { createAdminTitle } from '@/features/admin/create-admin-title'
import { ActionLog } from '@/features/admin/log/action-log'
import { requireAdmin } from '@/lib/session/me'

export const generateMetadata = createAdminTitle('log')

export default async function LogPage({ params }: PageProps<'/[door]/log'>) {
  await requireAdmin((await params).door)

  return <ActionLog />
}
