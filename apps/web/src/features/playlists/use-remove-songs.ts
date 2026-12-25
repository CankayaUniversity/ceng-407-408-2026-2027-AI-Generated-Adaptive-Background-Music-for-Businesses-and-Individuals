import { useTranslations } from 'next-intl'

import { useMessages } from '@/components/use-messages'
import type { Schema } from '@/lib/api/schema-type'

import { findPlaces } from './entries'
import { putBackSongs, removeSongs, type PlaylistChange } from './playlist-change'

export function useRemoveSongs(
  { entries }: Schema<'PlaylistDetails'>,
  onChange: (change: PlaylistChange) => void,
) {
  const text = useTranslations('playlist')
  const { showMessage, showUndo } = useMessages()

  return (songIds: ReadonlySet<string>) => {
    const removed = findPlaces(entries, songIds)
    const canReturn = removed.filter(({ entry }) => entry.song !== null)
    const message = text('removed', { count: removed.length })

    onChange(removeSongs(songIds))

    if (canReturn.length > 0) {
      showUndo(message, () => onChange(putBackSongs(canReturn)))
    } else {
      showMessage(message)
    }
  }
}
