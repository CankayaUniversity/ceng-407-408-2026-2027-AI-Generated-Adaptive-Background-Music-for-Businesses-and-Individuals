import { useTranslations } from 'next-intl'

import { ThreeSteps } from '@/components/three-steps'

import { Section } from './section'

export function HowItWorks() {
  const text = useTranslations('landing')

  return (
    <Section id="how" title={text('howItWorks')}>
      <ThreeSteps />
    </Section>
  )
}
