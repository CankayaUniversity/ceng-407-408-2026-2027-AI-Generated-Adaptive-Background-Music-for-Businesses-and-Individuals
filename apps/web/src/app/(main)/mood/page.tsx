import { useTranslations } from 'next-intl'

import { PageHeader } from '@/components/page-header'
import { MoodAnalysis } from '@/features/moods/mood-analysis'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('mood')

export default function MoodPage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader title={text('pages.mood')} description={text('mood.description')} />

      <MoodAnalysis />
    </>
  )
}
