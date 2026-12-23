import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { PageHeader } from '@/components/page-header'
import { SearchBox } from '@/features/search/search-box'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('search')

export default function SearchPage() {
  const text = useTranslations('search')

  return (
    <>
      <PageHeader title={text('title')} description={text('description')}>
        <ButtonLink href="/explore">{text('explore')}</ButtonLink>
      </PageHeader>

      <SearchBox />
    </>
  )
}
