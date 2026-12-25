import { useTranslations } from 'next-intl'

import { SoftChange } from '@/components/soft-change'
import { SongRow } from '@/components/song-list/song-row'
import { SongProgress } from '@/components/song-status/song-progress'
import type { Schema } from '@/lib/api/schema-type'
import { isInWork } from '@/lib/song-status'

import { EndedSong } from './ended-song'

type OwnSongProps = {
  status: Schema<'SongStatus'>
  onPlay: (song: Schema<'SongCard'>) => void
  onRemove: () => void
}

export function OwnSong({ status, onPlay, onRemove }: OwnSongProps) {
  const text = useTranslations('library')
  const { song } = status
  const title = status.title ?? text('newSong')

  if (song) {
    return (
      <SoftChange name="ready">
        <SongRow song={song} onPlay={() => onPlay(song)} />
      </SoftChange>
    )
  }

  return isInWork(status) ? (
    <SoftChange name="work">
      <SongProgress title={title} status={status} />
    </SoftChange>
  ) : (
    <SoftChange name="ended">
      <EndedSong title={title} status={status} onRemove={onRemove} />
    </SoftChange>
  )
}
