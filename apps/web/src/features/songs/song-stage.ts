import type { Schema } from '@/lib/api/schema-type'

type SongStatus = Schema<'SongStatus'>
type PlannedSong = Schema<'PlannedSong'>
type FailureReason = Schema<'FailureReason'>

export type SongStage =
  | { name: 'planned' }
  | { name: 'failed'; reason: FailureReason }
  | { name: 'checked'; status: SongStatus }
  | { name: 'waiting'; status: SongStatus }
  | { name: 'working'; status: SongStatus }
  | { name: 'ready'; song: Schema<'SongCard'> }

export function findStage({ status }: PlannedSong): SongStage {
  switch (status?.state) {
    case undefined:
    case 'canceled':
      return { name: 'planned' }
    case 'waiting':
      return { name: 'waiting', status }
    case 'working':
      return { name: 'working', status }
    case 'needs_review':
      return { name: 'checked', status }
    case 'failed':
      return { name: 'failed', reason: status.failure ?? 'other' }
    case 'ready':
      return status.song
        ? { name: 'ready', song: status.song }
        : { name: 'failed', reason: 'other' }
  }
}
