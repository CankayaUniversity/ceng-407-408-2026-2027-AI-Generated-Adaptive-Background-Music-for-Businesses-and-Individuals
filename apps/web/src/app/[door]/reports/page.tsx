import { createAdminTitle } from '@/features/admin/create-admin-title'
import { Reports } from '@/features/admin/reports/reports'
import { requireModerator } from '@/lib/session/me'

export const generateMetadata = createAdminTitle('reports')

export default async function ReportsPage({ params }: PageProps<'/[door]/reports'>) {
  await requireModerator((await params).door)

  return <Reports />
}
