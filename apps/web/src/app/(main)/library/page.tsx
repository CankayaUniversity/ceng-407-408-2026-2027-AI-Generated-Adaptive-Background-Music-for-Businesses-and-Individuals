import { getTranslations } from 'next-intl/server'

import { PageHeader } from '@/components/page-header'
import { LibraryTabs } from '@/features/library/library-tabs'
import { NewPlaylist } from '@/features/playlists/new-playlist'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('library')

export default async function LibraryPage() {
  await requireMe()

  const text = await getTranslations()

  return (
    <>
      <PageHeader title={text('pages.library')} description={text('library.description')}>
        <NewPlaylist />
      </PageHeader>

      <LibraryTabs />
    </>
  )
}
