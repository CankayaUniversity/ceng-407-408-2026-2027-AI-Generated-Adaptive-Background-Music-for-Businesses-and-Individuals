import { createAdminTitle } from '@/features/admin/create-admin-title'
import { People } from '@/features/admin/people/people'
import { requireAdmin } from '@/lib/session/me'

export const generateMetadata = () => createAdminTitle('people')

export default async function PeoplePage({ searchParams }: PageProps<'/admin/people'>) {
  await requireAdmin()

  const { words } = await searchParams

  return <People firstWords={typeof words === 'string' ? words : ''} />
}
