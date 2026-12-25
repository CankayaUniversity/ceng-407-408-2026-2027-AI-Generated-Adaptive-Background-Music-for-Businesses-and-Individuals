import { getTranslations } from 'next-intl/server'

import { ButtonLink } from '@/components/button-link'
import { PageHeader } from '@/components/page-header'
import { SearchView } from '@/features/search/search-view'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('search')

export default async function SearchPage() {
  await requireMe()

  const text = await getTranslations()

  return (
    <>
      <PageHeader title={text('pages.search')} description={text('search.description')}>
        <ButtonLink href="/explore">{text('pages.explore')}</ButtonLink>
      </PageHeader>

      <SearchView />
    </>
  )
}
