import { CheckCircleIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import styles from './guide-page.module.css'
import { GuidePicture } from './guide-picture'
import { guidePoints, type GuideStep } from './guide-steps'

export type Direction = 'forward' | 'back'

type GuidePageProps = {
  name: GuideStep
  direction: Direction | undefined
}

export function GuidePage({ name, direction }: GuidePageProps) {
  const text = useTranslations(`landing.guide.${name}`)

  return (
    <div className={styles.page} data-direction={direction}>
      <div className={styles.picture}>
        <GuidePicture step={name} />
      </div>

      <div className={styles.words}>
        <h2 id="guide-title">{text('title')}</h2>

        <p>{text('what')}</p>

        <ul>
          {guidePoints.map((point) => (
            <li key={point}>
              <CheckCircleIcon aria-hidden="true" />

              {text(`points.${point}`)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
