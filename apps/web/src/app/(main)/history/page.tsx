import { useTranslations } from 'next-intl'

import { PageHeader } from '@/components/page-header'
import { HistoryCard } from '@/features/player/history-card'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('history')

export default function HistoryPage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader title={text('pages.history')} description={text('history.description')} />

      <HistoryCard />
    </>
  )
}
