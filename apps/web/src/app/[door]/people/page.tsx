import { createAdminTitle } from '@/features/admin/create-admin-title'
import { People } from '@/features/admin/people/people'
import { requireAdmin } from '@/lib/session/me'

export const generateMetadata = createAdminTitle('people')

export default async function PeoplePage({ params, searchParams }: PageProps<'/[door]/people'>) {
  await requireAdmin((await params).door)

  const { words } = await searchParams

  return <People firstWords={typeof words === 'string' ? words : ''} />
}
