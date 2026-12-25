import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'

import styles from './onboarding-actions.module.css'
import { onboardingSteps, type OnboardingStep } from './onboarding-steps'

type OnboardingActionsProps = {
  step: OnboardingStep
  isLast: boolean
  isWaiting: boolean
  canContinue: boolean
  onBack: (() => void) | undefined
  onSkip: () => void
}

export function OnboardingActions({
  step,
  isLast,
  isWaiting,
  canContinue,
  onBack,
  onSkip,
}: OnboardingActionsProps) {
  const text = useTranslations()

  return (
    <footer className={styles.actions}>
      <Button look="quiet" disabled={isWaiting} onClick={onSkip}>
        {text('onboarding.skip')}
      </Button>

      <span className={styles.count} aria-hidden="true">
        {text('onboarding.count', {
          step: onboardingSteps.indexOf(step) + 1,
          total: onboardingSteps.length,
        })}
      </span>

      {onBack && (
        <Button disabled={isWaiting} onClick={onBack}>
          {text('shared.back')}
        </Button>
      )}

      <Button type="submit" look="primary" disabled={!canContinue || isWaiting}>
        {text(isLast ? 'onboarding.finish' : 'onboarding.next')}
      </Button>
    </footer>
  )
}
