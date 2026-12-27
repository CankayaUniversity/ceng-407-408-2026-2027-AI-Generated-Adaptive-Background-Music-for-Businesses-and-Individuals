import { ArrowPathIcon, TrashIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { SongStatusRow } from '@/components/song-status/song-status-row'
import { useMakeAgain } from '@/components/use-make-again'
import type { Schema } from '@/lib/api/schema-type'
import { useFailureText } from '@/lib/use-failure-text'

type EndedSongProps = {
  title: string
  status: Schema<'SongStatus'>
  onRemove: () => void
}

function canWorkNextTime({ state, failure }: Schema<'SongStatus'>): boolean {
  return (
    state === 'canceled' ||
    state === 'needs_review' ||
    failure === 'unavailable' ||
    failure === 'other'
  )
}

export function EndedSong({ title, status, onRemove }: EndedSongProps) {
  const text = useTranslations()
  const describeFailure = useFailureText()
  const { makeAgain, isWaiting } = useMakeAgain(status.id, title)

  function describeEnd() {
    switch (status.state) {
      case 'canceled':
        return text('songProgress.canceled')
      case 'waiting':
      case 'working':
      case 'ready':
      case 'failed':
      case 'needs_review':
        return describeFailure(status.failure ?? 'other')
    }
  }

  return (
    <SongStatusRow
      title={title}
      status={status}
      details={describeEnd()}
      actions={
        <>
          {canWorkNextTime(status) && (
            <IconButton
              label={`${text('song.again')}: ${title}`}
              Icon={ArrowPathIcon}
              disabled={isWaiting}
              onClick={makeAgain}
            />
          )}

          <IconButton
            label={`${text('library.remove')}: ${title}`}
            Icon={TrashIcon}
            onClick={onRemove}
          />
        </>
      }
    />
  )
}
