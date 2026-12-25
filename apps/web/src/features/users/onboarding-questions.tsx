import { AnimatePresence } from 'motion/react'
import { useTranslations } from 'next-intl'

import { PageHeader } from '@/components/page-header'

import { OnboardingActions } from './onboarding-actions'
import { OnboardingProgress } from './onboarding-progress'
import styles from './onboarding.module.css'
import type { OnboardingStep } from './onboarding-steps'
import { StepSlide } from './step-slide'
import { StyleTiles } from './style-tiles'
import type { useOnboarding } from './use-onboarding'
import { useUsername } from './use-username'
import { UsernameField } from './username-field'
import { VenueTiles } from './venue-tiles'

type OnboardingQuestionsProps = Omit<ReturnType<typeof useOnboarding>, 'step'> & {
  step: OnboardingStep
  ownUsername: string
}

export function OnboardingQuestions(onboarding: OnboardingQuestionsProps) {
  const { step, ownUsername, answers, answer, direction, isWaiting, next } = onboarding
  const text = useTranslations('onboarding')
  const username = useUsername(answers.username, ownUsername)

  const canContinue = {
    username: username.canSave,
    venue: answers.venue_type !== null,
    music: true,
  }[step]

  const questions = {
    username: (
      <UsernameField
        hideLabel
        value={answers.username}
        check={username}
        onChange={(name) => answer({ username: name })}
      />
    ),
    venue: (
      <VenueTiles venue={answers.venue_type} onChange={(venue) => answer({ venue_type: venue })} />
    ),
    music: (
      <StyleTiles
        chosen={answers.favourite_styles}
        onChange={(chosen) => answer({ favourite_styles: chosen })}
      />
    ),
  }

  return (
    <form
      className={styles.questions}
      onSubmit={(event) => {
        event.preventDefault()

        if (canContinue && !isWaiting) {
          next()
        }
      }}
    >
      <div className={styles.intro}>
        <PageHeader title={text('title')} description={text('description')} />

        <OnboardingProgress step={step} />
      </div>

      <div className={styles.slides}>
        <AnimatePresence initial={false} custom={direction}>
          <StepSlide
            key={step}
            direction={direction}
            title={text(`steps.${step}.title`)}
            hint={text(`steps.${step}.hint`)}
          >
            {questions[step]}
          </StepSlide>
        </AnimatePresence>
      </div>

      <OnboardingActions
        isLast={onboarding.isLast}
        isWaiting={isWaiting}
        canContinue={canContinue}
        onBack={onboarding.back}
        onSkip={onboarding.skip}
      />
    </form>
  )
}
