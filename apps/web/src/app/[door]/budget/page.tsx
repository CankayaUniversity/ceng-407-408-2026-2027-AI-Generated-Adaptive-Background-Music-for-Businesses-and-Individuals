import { BudgetSettings } from '@/features/admin/budget/budget-settings'
import { createAdminTitle } from '@/features/admin/create-admin-title'
import { requireAdmin } from '@/lib/session/me'

export const generateMetadata = createAdminTitle('budget')

export default async function BudgetPage({ params }: PageProps<'/[door]/budget'>) {
  await requireAdmin((await params).door)

  return <BudgetSettings />
}
