import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'

import { ButtonLink } from '@/components/button-link'
import { WaveBars } from '@/components/wave-bars'

import styles from './onboarding-end.module.css'

const firstMood = '/mood'

export function OnboardingEnd({ name }: { name: string }) {
  const text = useTranslations('onboarding.done')
  const router = useRouter()
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => heading.current?.focus(), [])

  return (
    <section className={styles.end}>
      <WaveBars
        className={styles.bars}
        barClassName={styles.bar}
        onEnd={() => router.replace(firstMood)}
      />

      <h1 ref={heading} className={styles.title} tabIndex={-1}>
        {text('title', { name })}
      </h1>

      <p className={styles.description}>{text('description')}</p>

      <div className={styles.action}>
        <ButtonLink href={firstMood} look="primary">
          {text('action')}
        </ButtonLink>
      </div>
    </section>
  )
}
