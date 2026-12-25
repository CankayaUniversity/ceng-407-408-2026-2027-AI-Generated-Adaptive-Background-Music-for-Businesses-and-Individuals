import { usePathname, useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { createAddress, writePlanAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { useMessages } from './use-messages'

export function useStartPlan() {
  const router = useRouter()
  const isOnPage = usePathname() === createAddress
  const { showProblem } = useMessages()
  const [isOpening, open] = useTransition()
  const plan = api.useMutation('post', '/api/plans', { onError: showProblem })

  return {
    isWaiting: plan.isPending || isOpening,

    startPlan: (body: Schema<'NewPlan'>) =>
      plan.mutate(
        { body },
        {
          onSuccess: ({ id }) =>
            open(() => router.push(writePlanAddress(id), { scroll: !isOnPage })),
        },
      ),
  }
}
