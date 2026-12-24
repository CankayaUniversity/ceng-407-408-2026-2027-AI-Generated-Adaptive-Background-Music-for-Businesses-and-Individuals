import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('explore')

export default function ExplorePage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader title={text('pages.explore')} description={text('explore.description')} />

      <Card title={text('explore.popular')}>
        <p>{text('explore.empty')}</p>
      </Card>
    </>
  )
}
