import { useTranslations } from 'next-intl'

import { api } from '@/lib/api/browser'

import { countPossibleSongs } from './count-possible-songs'
import { SongsLeft } from './songs-left'

export function useSongLimits() {
  const text = useTranslations('create')
  const query = api.useQuery('get', '/api/songs/allowance')

  if (!query.data) {
    return { query, count: null, isUsedUp: false, message: null }
  }

  const { left_today: left, in_line: inLine } = query.data
  const count = countPossibleSongs(query.data)

  if (left === 0) {
    return { query, count, isUsedUp: true, message: text('usedUp') }
  }

  return {
    query,
    count,
    isUsedUp: false,
    message: count === 0 ? text('lineIsFull', { count: inLine }) : <SongsLeft count={left} />,
  }
}
