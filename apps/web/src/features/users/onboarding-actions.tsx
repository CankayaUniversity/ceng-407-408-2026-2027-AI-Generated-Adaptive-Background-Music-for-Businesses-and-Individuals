import { ArrowRightIcon, CheckIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'

import styles from './onboarding-actions.module.css'

type OnboardingActionsProps = {
  isLast: boolean
  isWaiting: boolean
  canContinue: boolean
  onBack: (() => void) | undefined
  onSkip: () => void
}

export function OnboardingActions({
  isLast,
  isWaiting,
  canContinue,
  onBack,
  onSkip,
}: OnboardingActionsProps) {
  const text = useTranslations()
  const Icon = isLast ? CheckIcon : ArrowRightIcon

  return (
    <footer className={styles.actions}>
      <Button look="quiet" disabled={isWaiting} onClick={onSkip}>
        {text('onboarding.skip')}
      </Button>

      {onBack && (
        <Button disabled={isWaiting} onClick={onBack}>
          {text('shared.back')}
        </Button>
      )}

      <Button type="submit" look="primary" disabled={!canContinue || isWaiting}>
        {text(isLast ? 'onboarding.finish' : 'onboarding.next')}

        <Icon aria-hidden="true" />
      </Button>
    </footer>
  )
}
