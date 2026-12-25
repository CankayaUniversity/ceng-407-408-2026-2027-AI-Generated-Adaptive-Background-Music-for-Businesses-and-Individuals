'use client'

import { useEffect, useRef } from 'react'

import { TwoColumns } from '@/components/two-columns'
import { useStartPlan } from '@/components/use-start-plan'
import { bringIntoView } from '@/lib/bring-into-view'

import { PlanPanel } from './plan-panel'
import { SongWishes } from './song-wishes'
import { usePlan } from './use-plan'
import { useWishes } from './use-wishes'
import { writePlan } from './wishes'

export function SongPlanner({ planId }: { planId: string | undefined }) {
  const panel = useRef<HTMLDivElement>(null)
  const query = usePlan(planId)
  const form = useWishes(query.data)
  const { isWaiting, startPlan } = useStartPlan()
  const isSettled = !form.moods.isPending

  useEffect(() => {
    if (panel.current && isSettled && (isWaiting || planId !== undefined)) {
      bringIntoView(panel.current)
    }
  }, [isSettled, isWaiting, planId])

  function plan() {
    form.change(form.wishes)
    startPlan(writePlan(form.wishes))
  }

  return (
    <TwoColumns>
      <SongWishes form={form} isWaiting={isWaiting} onPlan={plan} />

      <PlanPanel
        ref={panel}
        query={query}
        isChosen={planId !== undefined}
        isWaiting={isWaiting}
        onPlan={plan}
      />
    </TwoColumns>
  )
}
