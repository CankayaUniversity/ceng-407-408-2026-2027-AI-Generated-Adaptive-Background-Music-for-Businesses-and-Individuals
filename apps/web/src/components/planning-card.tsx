import { useTranslations } from 'next-intl'

import { WaitingCard } from './waiting-card'

export function PlanningCard() {
  const text = useTranslations('plan')

  return <WaitingCard title={text('waiting')} description={text('waitingDescription')} />
}
