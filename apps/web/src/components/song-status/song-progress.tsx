import { XMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { findTimeLeft } from './find-time-left'
import { ProgressBar } from './progress-bar'
import { SongStatusRow } from './song-status-row'

type SongProgressProps = {
  title: string
  status: Schema<'SongStatus'>
}

export function SongProgress({ title, status }: SongProgressProps) {
  const text = useTranslations('songProgress')
  const { showProblem } = useMessages()
  const cancel = api.useMutation('post', '/api/songs/{song_id}/cancel', { onError: showProblem })
  const { id, state, place_in_line: place, seconds_left: secondsLeft } = status

  function describePlace() {
    if (place === null) {
      return text('working')
    }

    return place === 1 ? text('next') : text('line', { count: place - 1 })
  }

  function describeTime(seconds: number) {
    const time = findTimeLeft(seconds)

    return time.unit === 'soon' ? text('soon') : text(time.unit, { count: time.count })
  }

  const details = [describePlace(), ...(secondsLeft === null ? [] : [describeTime(secondsLeft)])]

  return (
    <SongStatusRow
      title={title}
      status={status}
      details={details.join('. ')}
      actions={
        <IconButton
          label={`${text('cancel')}: ${title}`}
          Icon={XMarkIcon}
          disabled={cancel.isPending || cancel.isSuccess}
          onClick={() => cancel.mutate({ params: { path: { song_id: id } } })}
        />
      }
    >
      {state === 'working' && <ProgressBar label={title} secondsLeft={secondsLeft} />}
    </SongStatusRow>
  )
}
