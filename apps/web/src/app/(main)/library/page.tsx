import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { Card } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('library')

export default function LibraryPage() {
  const text = useTranslations('library')

  return (
    <>
      <PageHeader title={text('title')} description={text('description')}>
        <ButtonLink href="/history">{text('history')}</ButtonLink>
      </PageHeader>

      <Card title={text('playlists')}>
        <p>{text('empty')}</p>
      </Card>
    </>
  )
}
