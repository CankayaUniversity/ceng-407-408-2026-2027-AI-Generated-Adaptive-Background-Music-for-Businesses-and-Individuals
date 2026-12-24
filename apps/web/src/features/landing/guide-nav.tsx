import { useTranslations } from 'next-intl'

import { guideSteps } from './guide-steps'
import styles from './guide-nav.module.css'

type GuideNavProps = {
  current: number
  onSelect: (step: number) => void
}

export function GuideNav({ current, onSelect }: GuideNavProps) {
  const text = useTranslations('landing.guide')

  return (
    <ol className={styles.steps}>
      {guideSteps.map(({ name, Icon }, step) => (
        <li key={name} data-done={step <= current}>
          <button
            type="button"
            aria-current={step === current ? 'step' : undefined}
            onClick={() => onSelect(step)}
          >
            <i>
              <Icon aria-hidden="true" />
            </i>

            <span>{text(`${name}.label`)}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}
