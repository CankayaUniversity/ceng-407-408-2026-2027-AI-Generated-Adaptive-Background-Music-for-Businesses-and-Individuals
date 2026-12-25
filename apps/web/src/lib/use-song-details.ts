import { useTranslations } from 'next-intl'

import type { Song } from './player/song'
import { writeTime } from './time'

export function useSongDetails({ maker, length_ms: length, genre }: Song): string {
  const text = useTranslations('genres')

  return [maker.name, writeTime(length / 1000), text(genre)].join(' · ')
}
