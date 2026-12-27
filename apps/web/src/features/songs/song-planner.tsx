'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { ErrorState } from '@/components/error-state'
import { PlanningCard } from '@/components/planning-card'
import { SoftChange } from '@/components/soft-change'
import { StepCard } from '@/components/step-card'
import { StepPlace } from '@/components/step-place'
import { useStartPlan } from '@/components/use-start-plan'
import { createAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

import { PlanProblem } from './plan-problem'
import { PlanSongs } from './plan-songs'
import { SongWishes } from './song-wishes'
import { usePlan } from './use-plan'
import { useWishes } from './use-wishes'
import { readWishes, writePlan } from './wishes'

type Step =
  | { name: 'failed'; plan: Schema<'Plan'> }
  | { name: 'planning' }
  | { name: 'problem'; problem: unknown }
  | { name: 'songs'; plan: Schema<'Plan'> }
  | { name: 'wishes' }

export function SongPlanner({ planId }: { planId: string | undefined }) {
  const text = useTranslations()
  const router = useRouter()
  const query = usePlan(planId)
  const form = useWishes(query.data)
  const { isWaiting, startPlan } = useStartPlan()

  function findStep(): Step {
    if (isWaiting) {
      return { name: 'planning' }
    }

    if (planId === undefined) {
      return { name: 'wishes' }
    }

    switch (query.data?.state) {
      case 'ready':
        return { name: 'songs', plan: query.data }
      case 'failed':
        return { name: 'failed', plan: query.data }
      case 'working':
        return { name: 'planning' }
      case undefined:
        return query.isError ? { name: 'problem', problem: query.error } : { name: 'planning' }
    }
  }

  function plan() {
    form.change(form.wishes)
    startPlan(writePlan(form.wishes))
  }

  function changeWishes(old: Schema<'Plan'>) {
    form.change(readWishes(old))
    router.push(createAddress, { scroll: false })
  }

  function showStep(step: Step) {
    switch (step.name) {
      case 'wishes':
        return <SongWishes form={form} onPlan={plan} />
      case 'planning':
        return <PlanningCard />
      case 'problem':
        return (
          <StepCard>
            <ErrorState problem={step.problem} onRetry={() => void query.refetch()} />
          </StepCard>
        )
      case 'failed':
        return (
          <PlanProblem
            reason={step.plan.failure ?? 'other'}
            onPlan={plan}
            onChange={() => changeWishes(step.plan)}
          />
        )
      case 'songs':
        return (
          <PlanSongs
            plan={step.plan}
            reload={query.refetch}
            onChange={() => changeWishes(step.plan)}
          />
        )
    }
  }

  const step = findStep()

  const labels: Record<Step['name'], string> = {
    failed: text('plan.failed'),
    planning: text('plan.waiting'),
    problem: '',
    songs: text('plan.title'),
    wishes: '',
  }

  return (
    <StepPlace step={step.name} label={labels[step.name]}>
      <SoftChange name={step.name}>{showStep(step)}</SoftChange>
    </StepPlace>
  )
}
