import { createAdminTitle } from '@/features/admin/create-admin-title'
import { Services } from '@/features/admin/services/services'
import { requireAdmin } from '@/lib/session/me'

export const generateMetadata = createAdminTitle('services')

export default async function ServicesPage({ params }: PageProps<'/[door]/services'>) {
  await requireAdmin((await params).door)

  return <Services />
}
