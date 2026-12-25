import { createAdminTitle } from '@/features/admin/create-admin-title'
import { SiteSettings } from '@/features/admin/site/site-settings'
import { requireAdmin } from '@/lib/session/me'

export const generateMetadata = () => createAdminTitle('site')

export default async function SiteSettingsPage() {
  await requireAdmin()

  return <SiteSettings />
}
