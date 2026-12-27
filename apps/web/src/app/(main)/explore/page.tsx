import { ExploreView } from '@/features/explore/explore-view'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('explore')

export default async function ExplorePage() {
  await requireMe()

  return <ExploreView />
}
