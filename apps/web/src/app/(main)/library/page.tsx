import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { PageHeader } from '@/components/page-header'
import { LibraryTabs } from '@/features/player/library-tabs'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('library')

export default function LibraryPage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader title={text('pages.library')} description={text('library.description')}>
        <ButtonLink href="/history">{text('pages.history')}</ButtonLink>
      </PageHeader>

      <LibraryTabs />
    </>
  )
}
