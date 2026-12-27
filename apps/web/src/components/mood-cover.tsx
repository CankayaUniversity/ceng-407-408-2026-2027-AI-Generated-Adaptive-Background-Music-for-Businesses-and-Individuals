import type { Mood } from '@/lib/mood'

import { Cover } from './cover'

type MoodCoverProps = {
  id: string
  mood: Mood
  look?: 'tile' | 'whole'
}

export function MoodCover({ id, mood, look }: MoodCoverProps) {
  return <Cover song={{ ...mood, id, genre: 'ambient' }} look={look} />
}
