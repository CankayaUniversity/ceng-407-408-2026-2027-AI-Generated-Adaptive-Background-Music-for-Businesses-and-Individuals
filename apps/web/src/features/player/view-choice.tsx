import { useTranslations } from 'next-intl'

import { ChoiceGroup } from '@/components/choice-group'

import { viewTabs, type ViewTab } from './player-view'

type ViewChoiceProps = {
  tab: ViewTab
  onSelect: (tab: ViewTab) => void
}

export function ViewChoice({ tab, onSelect }: ViewChoiceProps) {
  const text = useTranslations('player')

  return (
    <ChoiceGroup
      label={text('views')}
      look="tabs"
      choices={viewTabs.map((value) => ({ value, label: text(`view.${value}`) }))}
      value={tab}
      onChange={onSelect}
    />
  )
}
