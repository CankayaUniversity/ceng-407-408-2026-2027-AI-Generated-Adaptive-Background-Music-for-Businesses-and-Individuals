import { DocumentTextIcon, MusicalNoteIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LoadingRows } from '@/components/loading-rows'
import type { Schema } from '@/lib/api/schema-type'
import { useFailureText } from '@/lib/use-failure-text'

export type PlanStage =
  | { name: 'nothing' }
  | { name: 'planning' }
  | { name: 'problem'; problem: unknown; onRetry: () => void }
  | { name: 'failed'; reason: Schema<'FailureReason'>; onPlan: () => void }

const songsOfPlan = 5

export function PlanState({ stage }: { stage: PlanStage }) {
  const text = useTranslations()
  const describeFailure = useFailureText()

  switch (stage.name) {
    case 'nothing':
      return (
        <EmptyState
          look="quiet"
          title={text('shared.noSongs')}
          description={text('create.noSongsDescription')}
          icon={<MusicalNoteIcon aria-hidden="true" />}
        />
      )
    case 'planning':
      return (
        <Card
          title={text('plan.waiting')}
          icon={<DocumentTextIcon aria-hidden="true" />}
          description={text('plan.waitingDescription')}
        >
          <LoadingRows count={songsOfPlan} />
        </Card>
      )
    case 'problem':
      return (
        <Card title={text('plan.title')} icon={<DocumentTextIcon aria-hidden="true" />}>
          <ErrorState problem={stage.problem} onRetry={stage.onRetry} />
        </Card>
      )
    case 'failed':
      return (
        <EmptyState
          title={text('plan.failed')}
          description={describeFailure(stage.reason)}
          icon={<DocumentTextIcon aria-hidden="true" />}
        >
          <Button onClick={stage.onPlan}>{text('plan.again')}</Button>
        </EmptyState>
      )
  }
}
