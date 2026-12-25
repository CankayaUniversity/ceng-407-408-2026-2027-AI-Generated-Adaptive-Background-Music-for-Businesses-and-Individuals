import { useTranslations } from 'next-intl'

import { ChoiceGroup } from '@/components/choice-group'

import { songLengths, type SongLength } from './wishes'

type SoundChoicesProps = {
  hasVocals: boolean
  length: SongLength
  onChange: (change: { hasVocals?: boolean; length?: SongLength }) => void
}

const vocals = ['without', 'with'] as const

export function SoundChoices({ hasVocals, length, onChange }: SoundChoicesProps) {
  const text = useTranslations('create')

  return (
    <>
      <ChoiceGroup
        label={text('vocals.label')}
        look="segments"
        choices={vocals.map((value) => ({ value, label: text(`vocals.${value}`) }))}
        value={hasVocals ? 'with' : 'without'}
        onChange={(value) => onChange({ hasVocals: value === 'with' })}
      />

      <ChoiceGroup
        label={text('length')}
        look="segments"
        choices={songLengths.map((value) => ({ value, label: text('minutes', { count: value }) }))}
        value={length}
        onChange={(value) => onChange({ length: value })}
      />
    </>
  )
}
