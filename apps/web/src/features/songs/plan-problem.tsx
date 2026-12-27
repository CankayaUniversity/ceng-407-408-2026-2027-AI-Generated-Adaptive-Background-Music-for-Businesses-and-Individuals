import { DocumentTextIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty-state'
import type { Schema } from '@/lib/api/schema-type'
import { useFailureText } from '@/lib/use-failure-text'

import styles from './plan-problem.module.css'

type PlanProblemProps = {
  reason: Schema<'FailureReason'>
  onPlan: () => void
  onChange: () => void
}

export function PlanProblem({ reason, onPlan, onChange }: PlanProblemProps) {
  const text = useTranslations()
  const describeFailure = useFailureText()

  return (
    <EmptyState
      title={text('plan.failed')}
      description={describeFailure(reason)}
      icon={<DocumentTextIcon aria-hidden="true" />}
    >
      <div className={styles.actions}>
        <Button look="primary" onClick={onPlan}>
          {text('shared.tryAgain')}
        </Button>

        <Button onClick={onChange}>{text('plan.change')}</Button>
      </div>
    </EmptyState>
  )
}
