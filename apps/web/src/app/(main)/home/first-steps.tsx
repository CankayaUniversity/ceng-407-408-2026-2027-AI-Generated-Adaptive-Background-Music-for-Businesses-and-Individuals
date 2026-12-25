import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { ThreeSteps } from '@/components/three-steps'

export function FirstSteps() {
  const text = useTranslations('home.start')

  return (
    <Card title={text('title')} description={text('description')}>
      <ThreeSteps />
    </Card>
  )
}
