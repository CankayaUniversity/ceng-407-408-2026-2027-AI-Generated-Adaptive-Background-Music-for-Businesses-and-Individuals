import { XMarkIcon } from '@heroicons/react/24/outline'
import { PlayIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { SortableRow } from '@/components/sortable/sortable-row'
import { focusNextRow } from '@/lib/focus-next-row'
import { usePlayer } from '@/lib/player/player'
import type { QueueEntry } from '@/lib/player/queue'

import { QueueSong } from './queue-song'

type QueueRowProps = {
  entry: QueueEntry
  place: number
}

export function QueueRow({ entry: { key, song }, place }: QueueRowProps) {
  const text = useTranslations('player')
  const jump = usePlayer((player) => player.jump)
  const removeFromQueue = usePlayer((player) => player.removeFromQueue)

  return (
    <SortableRow id={key} title={song.title} place={place}>
      <QueueSong song={song} />

      <IconButton
        label={`${text('remove')}: ${song.title}`}
        Icon={XMarkIcon}
        look="player"
        onClick={({ currentTarget }) => {
          focusNextRow(currentTarget)
          removeFromQueue(key)
        }}
      />

      <IconButton
        label={`${text('play')}: ${song.title}`}
        Icon={PlayIcon}
        look="player"
        onClick={({ currentTarget }) => {
          focusNextRow(currentTarget)
          jump(key)
        }}
      />
    </SortableRow>
  )
}
