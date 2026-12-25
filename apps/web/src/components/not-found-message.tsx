import { useTranslations } from 'next-intl'

import { landingAddress } from '@/lib/addresses'

import { ButtonLink } from './button-link'
import { EmptyState } from './empty-state'

export function NotFoundMessage() {
  const text = useTranslations('notFound')

  return (
    <EmptyState heading="h1" title={text('title')} description={text('description')}>
      <ButtonLink href={landingAddress} look="primary">
        {text('action')}
      </ButtonLink>
    </EmptyState>
  )
}
