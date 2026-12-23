import { SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { TwoColumns } from '@/components/two-columns'
import { PhotoCard } from '@/features/moods/photo-card'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('mood')

export default function MoodPage() {
  const text = useTranslations('mood')

  return (
    <>
      <PageHeader title={text('title')} description={text('description')} />

      <TwoColumns>
        <PhotoCard />

        <EmptyState
          look="quiet"
          title={text('noMood')}
          description={text('noMoodDescription')}
          icon={<SparklesIcon aria-hidden="true" />}
        />
      </TwoColumns>
    </>
  )
}
