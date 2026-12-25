import { useTranslations } from 'next-intl'

import { Select } from '@/components/select'
import { longestCrossfade } from '@/lib/limits'

type CrossfadeSelectProps = {
  seconds: number
  onChange: (seconds: number) => void
}

export function CrossfadeSelect({ seconds, onChange }: CrossfadeSelectProps) {
  const text = useTranslations('settings.playback')

  const choices = Array.from({ length: longestCrossfade + 1 }, (_, count) => ({
    value: String(count),
    label: count === 0 ? text('noCrossfade') : text('seconds', { count }),
  }))

  return (
    <Select
      label={text('crossfade')}
      choices={choices}
      value={String(seconds)}
      onChange={(chosen) => onChange(Number(chosen))}
    />
  )
}
