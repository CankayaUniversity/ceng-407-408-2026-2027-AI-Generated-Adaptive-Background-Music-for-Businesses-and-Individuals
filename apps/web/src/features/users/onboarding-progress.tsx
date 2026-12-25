import { clsx } from 'clsx'
import { useTranslations } from 'next-intl'

import styles from './onboarding-progress.module.css'
import { onboardingSteps, type OnboardingStep } from './onboarding-steps'

export function OnboardingProgress({ step }: { step: OnboardingStep }) {
  const text = useTranslations('onboarding')
  const current = onboardingSteps.indexOf(step)

  return (
    <ol className={styles.progress} aria-label={text('progress')}>
      {onboardingSteps.map((name, place) => (
        <li
          key={name}
          className={clsx(styles.step, place <= current && styles.reached)}
          aria-current={place === current ? 'step' : undefined}
        >
          <span className={styles.number}>{place + 1}</span>

          <span>{text(`steps.${name}.label`)}</span>
        </li>
      ))}
    </ol>
  )
}
