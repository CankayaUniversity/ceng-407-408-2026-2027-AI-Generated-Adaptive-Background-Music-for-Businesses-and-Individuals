import { useTranslations } from 'next-intl'

import { PageHeader } from '@/components/page-header'
import { ExploreSongs } from '@/features/player/explore-songs'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('explore')

export default function ExplorePage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader title={text('pages.explore')} description={text('explore.description')} />

      <ExploreSongs />
    </>
  )
}
