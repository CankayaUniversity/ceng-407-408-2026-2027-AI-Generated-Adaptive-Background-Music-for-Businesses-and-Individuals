import { AnimatePresence } from 'motion/react'
import { Activity, type Ref } from 'react'

import { FadeLayer } from '@/components/fade-layer'

import styles from './plan-panel.module.css'
import { PlanSongs } from './plan-songs'
import { PlanState, type PlanStage } from './plan-state'
import type { usePlan } from './use-plan'

type PlanPanelProps = {
  ref: Ref<HTMLDivElement>
  query: ReturnType<typeof usePlan>
  isChosen: boolean
  isWaiting: boolean
  onPlan: () => void
}

export function PlanPanel({ ref, query, isChosen, isWaiting, onPlan }: PlanPanelProps) {
  const { data: plan } = query
  const readyPlan = plan?.state === 'ready' ? plan : null
  const isShown = readyPlan !== null && !isWaiting

  function findStage(): PlanStage {
    if (isWaiting || plan?.state === 'working') {
      return { name: 'planning' }
    }

    if (!isChosen) {
      return { name: 'nothing' }
    }

    if (plan?.state === 'failed') {
      return { name: 'failed', reason: plan.failure ?? 'other', onPlan }
    }

    return query.isError
      ? { name: 'problem', problem: query.error, onRetry: () => void query.refetch() }
      : { name: 'planning' }
  }

  const stage = findStage()

  return (
    <div ref={ref} className={styles.panel}>
      <AnimatePresence initial={false}>
        {!isShown && (
          <FadeLayer key={stage.name}>
            <PlanState stage={stage} />
          </FadeLayer>
        )}
      </AnimatePresence>

      {readyPlan && (
        <Activity key={readyPlan.id} mode={isShown ? 'visible' : 'hidden'}>
          <PlanSongs plan={readyPlan} reload={query.refetch} onPlanAgain={onPlan} />
        </Activity>
      )}
    </div>
  )
}
