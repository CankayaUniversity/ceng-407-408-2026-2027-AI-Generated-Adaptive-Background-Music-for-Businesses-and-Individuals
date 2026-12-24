import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { Card } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { SampleSongs } from '@/features/player/sample-songs'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('library')

export default function LibraryPage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader title={text('pages.library')} description={text('library.description')}>
        <ButtonLink href="/history">{text('pages.history')}</ButtonLink>
      </PageHeader>

      <Card title={text('library.playlists')}>
        <p>{text('library.empty')}</p>
      </Card>

      <SampleSongs />
    </>
  )
}
