'use client'

import type { Schema } from '@/lib/api/schema-type'

import { OnboardingEnd } from './onboarding-end'
import { OnboardingQuestions } from './onboarding-questions'
import styles from './onboarding.module.css'
import { useOnboarding } from './use-onboarding'

export function Onboarding({ me }: { me: Schema<'Me'> }) {
  const { step, ...onboarding } = useOnboarding(me)

  return (
    <div className={styles.onboarding}>
      {step ? (
        <OnboardingQuestions step={step} ownUsername={me.username} {...onboarding} />
      ) : (
        <OnboardingEnd name={me.name} />
      )}
    </div>
  )
}
