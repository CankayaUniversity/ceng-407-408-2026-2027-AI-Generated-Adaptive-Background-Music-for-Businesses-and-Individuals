import { createAdminTitle } from '@/features/admin/create-admin-title'
import { BudgetSettings } from '@/features/admin/budget/budget-settings'
import { requireAdmin } from '@/lib/session/me'

export const generateMetadata = () => createAdminTitle('budget')

export default async function BudgetSettingsPage() {
  await requireAdmin()

  return <BudgetSettings />
}
