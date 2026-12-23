import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { TwoColumns } from '@/components/two-columns'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('home')

export default function HomePage() {
  const text = useTranslations('home')

  return (
    <>
      <PageHeader title={text('title')} description={text('description')}>
        <ButtonLink href="/mood" look="primary">
          {text('analyze')}
        </ButtonLink>

        <ButtonLink href="/create">{text('generate')}</ButtonLink>
      </PageHeader>

      <TwoColumns>
        <EmptyState title={text('noSongs')} description={text('noSongsDescription')}>
          <ButtonLink href="/create">{text('generate')}</ButtonLink>
        </EmptyState>

        <EmptyState title={text('noMood')} description={text('noMoodDescription')}>
          <ButtonLink href="/mood">{text('analyze')}</ButtonLink>
        </EmptyState>
      </TwoColumns>
    </>
  )
}
