'use client'

import { useTranslations } from 'next-intl'

import { Button } from './button'
import { EmptyState } from './empty-state'

export function PageProblem({ onRetry }: { onRetry: () => void }) {
  const text = useTranslations()

  return (
    <EmptyState
      heading="h1"
      title={text('problems.pageTitle')}
      description={text('problems.pageDescription')}
    >
      <Button look="primary" onClick={onRetry}>
        {text('shared.tryAgain')}
      </Button>
    </EmptyState>
  )
}
