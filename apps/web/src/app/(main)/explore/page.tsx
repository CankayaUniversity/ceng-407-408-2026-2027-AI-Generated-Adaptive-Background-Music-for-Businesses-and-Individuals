import { getTranslations } from 'next-intl/server'

import { PageHeader } from '@/components/page-header'
import { ExploreView } from '@/features/explore/explore-view'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('explore')

export default async function ExplorePage() {
  await requireMe()

  const text = await getTranslations()

  return (
    <>
      <PageHeader title={text('pages.explore')} description={text('explore.description')} />

      <ExploreView />
    </>
  )
}
