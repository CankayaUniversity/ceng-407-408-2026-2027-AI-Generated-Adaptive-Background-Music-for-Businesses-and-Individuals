import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { PageHeader } from '@/components/page-header'
import { createPageTitle } from '@/lib/page-title'

import { SongSearch } from './song-search'

export const generateMetadata = () => createPageTitle('search')

export default function SearchPage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader title={text('pages.search')} description={text('search.description')}>
        <ButtonLink href="/explore">{text('pages.explore')}</ButtonLink>
      </PageHeader>

      <SongSearch />
    </>
  )
}
