import { useTranslations } from 'next-intl'

import { songLengths, type Sound } from '@/lib/song-sound'

import { ChoiceGroup } from './choice-group'

type SoundChoicesProps = {
  sound: Sound
  onChange: (change: Partial<Sound>) => void
}

const vocals = ['without', 'with'] as const

export function SoundChoices({ sound, onChange }: SoundChoicesProps) {
  const text = useTranslations('songSound')

  return (
    <>
      <ChoiceGroup
        label={text('vocals.label')}
        look="segments"
        choices={vocals.map((value) => ({ value, label: text(`vocals.${value}`) }))}
        value={sound.hasVocals ? 'with' : 'without'}
        onChange={(value) => onChange({ hasVocals: value === 'with' })}
      />

      <ChoiceGroup
        label={text('length')}
        look="segments"
        choices={songLengths.map((value) => ({ value, label: text('minutes', { count: value }) }))}
        value={sound.length}
        onChange={(value) => onChange({ length: value })}
      />
    </>
  )
}
