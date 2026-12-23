import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('explore')

export default function ExplorePage() {
  const text = useTranslations('explore')

  return (
    <>
      <PageHeader title={text('title')} description={text('description')} />

      <Card title={text('popular')}>
        <p>{text('empty')}</p>
      </Card>
    </>
  )
}
