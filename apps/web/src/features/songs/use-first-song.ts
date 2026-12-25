import { useState } from 'react'

import { useNewestSongs } from '@/lib/song-status'

export function useFirstSong(readyInPlan: number): boolean {
  const newest = useNewestSongs()
  const [readyAtStart] = useState(readyInPlan)

  const readySongs = newest?.filter(({ state }) => state === 'ready').length ?? 0

  return readyAtStart === 0 && readyInPlan === 1 && readySongs === 1
}
