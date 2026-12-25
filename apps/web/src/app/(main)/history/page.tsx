import { HistoryView } from '@/features/history/history-view'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('history')

export default async function HistoryPage() {
  await requireMe()

  return <HistoryView />
}
