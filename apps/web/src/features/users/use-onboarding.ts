import { useState } from 'react'

import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { onboardingSteps, type OnboardingStep } from './onboarding-steps'
import type { Direction } from './step-slide'

type Answers = Pick<Schema<'Me'>, 'favourite_styles' | 'username' | 'venue_type'>
type Changes = Schema<'ChangedMe'>

function pickChanges(step: OnboardingStep, answers: Answers): Changes {
  switch (step) {
    case 'username':
      return { username: answers.username }

    case 'venue':
      return { venue_type: answers.venue_type }

    case 'music':
      return { favourite_styles: answers.favourite_styles }
  }
}

export function useOnboarding({ username, venue_type, favourite_styles }: Schema<'Me'>) {
  const { showProblem } = useMessages()
  const [answers, setAnswers] = useState<Answers>({ username, venue_type, favourite_styles })
  const [place, setPlace] = useState(0)
  const [direction, setDirection] = useState<Direction>(0)
  const change = api.useMutation('patch', '/api/users/me', { onError: showProblem })
  const step = onboardingSteps[place]
  const isLast = place === onboardingSteps.length - 1

  function move(distance: -1 | 1) {
    setDirection(distance)
    setPlace(place + distance)
  }

  function save(changes: Changes) {
    change.mutate(
      { body: isLast ? { ...changes, has_finished_onboarding: true } : changes },
      { onSuccess: () => move(1) },
    )
  }

  return {
    answers,
    answer: (changed: Partial<Answers>) => setAnswers({ ...answers, ...changed }),
    step,
    direction,
    isLast,
    isWaiting: change.isPending,
    next: () => step && save(pickChanges(step, answers)),
    skip: () => (isLast ? save({}) : move(1)),
    back: place > 0 ? () => move(-1) : undefined,
  }
}
