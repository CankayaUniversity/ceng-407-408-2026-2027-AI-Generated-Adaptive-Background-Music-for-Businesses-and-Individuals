import { getTranslations } from 'next-intl/server'

import { PageHeader } from '@/components/page-header'
import { MoodAnalysis } from '@/features/moods/mood-analysis'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('mood')

export default async function MoodPage() {
  await requireMe()

  const text = await getTranslations()

  return (
    <>
      <PageHeader title={text('pages.mood')} description={text('mood.description')} />

      <MoodAnalysis />
    </>
  )
}
