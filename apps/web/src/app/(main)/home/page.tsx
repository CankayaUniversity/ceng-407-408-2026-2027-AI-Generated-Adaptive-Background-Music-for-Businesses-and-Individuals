import { getTranslations } from 'next-intl/server'

import { ButtonLink } from '@/components/button-link'
import { PageHeader } from '@/components/page-header'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

import { HomeContent } from './home-content'

export const generateMetadata = () => createPageTitle('home')

export default async function HomePage() {
  const { name } = await requireMe()
  const text = await getTranslations()

  return (
    <>
      <PageHeader title={text('home.title', { name })}>
        <ButtonLink href="/create" look="primary">
          {text('pages.create')}
        </ButtonLink>
      </PageHeader>

      <HomeContent />
    </>
  )
}
