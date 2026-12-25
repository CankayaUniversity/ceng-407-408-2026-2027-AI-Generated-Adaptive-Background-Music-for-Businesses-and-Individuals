import { useTranslations } from 'next-intl'

import type { Schema } from './api/schema-type'
import { splitLength } from './time'

type Contents = Pick<Schema<'PlaylistCard'>, 'length_ms' | 'song_count'>

export function usePlaylistDetails({ song_count: count, length_ms: length }: Contents): string {
  const text = useTranslations('shared')
  const songCount = text('songCount', { count })

  return count === 0 ? songCount : `${songCount} · ${text('length', splitLength(length / 1000))}`
}
