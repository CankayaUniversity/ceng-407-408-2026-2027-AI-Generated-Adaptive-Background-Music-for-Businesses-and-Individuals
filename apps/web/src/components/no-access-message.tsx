import { useTranslations } from 'next-intl'

import { landingAddress } from '@/lib/addresses'

import { ButtonLink } from './button-link'
import { EmptyState } from './empty-state'

export function NoAccessMessage() {
  const text = useTranslations()

  return (
    <EmptyState
      heading="h1"
      title={text('noAccess.title')}
      description={text('noAccess.description')}
    >
      <ButtonLink href={landingAddress} look="primary">
        {text('notFound.action')}
      </ButtonLink>
    </EmptyState>
  )
}
