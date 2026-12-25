import { getTranslations } from 'next-intl/server'

import { PageHeader } from '@/components/page-header'
import { SongPlanner } from '@/features/songs/song-planner'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('create')

export default async function CreatePage({ searchParams }: PageProps<'/create'>) {
  await requireMe()

  const text = await getTranslations('create')
  const { plan } = await searchParams

  return (
    <>
      <PageHeader title={text('title')} description={text('description')} />

      <SongPlanner planId={typeof plan === 'string' ? plan : undefined} />
    </>
  )
}
