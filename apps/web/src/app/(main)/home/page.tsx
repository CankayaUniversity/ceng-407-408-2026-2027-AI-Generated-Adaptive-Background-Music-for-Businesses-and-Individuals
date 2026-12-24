import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { TwoColumns } from '@/components/two-columns'
import { MoodOverview } from '@/features/moods/mood-overview'
import { HomeSongs } from '@/features/player/home-songs'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('home')

export default function HomePage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader title={text('home.title')} description={text('home.description')}>
        <ButtonLink href="/mood" look="primary">
          {text('shared.analyzeMood')}
        </ButtonLink>

        <ButtonLink href="/create">{text('pages.create')}</ButtonLink>
      </PageHeader>

      <TwoColumns>
        <EmptyState title={text('shared.noSongs')} description={text('home.noSongsDescription')}>
          <ButtonLink href="/create">{text('pages.create')}</ButtonLink>
        </EmptyState>

        <EmptyState title={text('shared.noMood')} description={text('home.noMoodDescription')}>
          <ButtonLink href="/mood">{text('shared.analyzeMood')}</ButtonLink>
        </EmptyState>
      </TwoColumns>

      <MoodOverview />

      <HomeSongs />
    </>
  )
}
