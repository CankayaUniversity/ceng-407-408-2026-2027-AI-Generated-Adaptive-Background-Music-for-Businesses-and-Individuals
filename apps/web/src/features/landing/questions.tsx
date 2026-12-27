import { PlusIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import styles from './questions.module.css'
import { Section } from './section'

const topics = ['photo', 'sound', 'save', 'project'] as const

export function Questions() {
  const text = useTranslations('landing.questions')

  return (
    <Section id="questions" title={text('title')}>
      <div className={styles.questions}>
        {topics.map((topic) => (
          <details key={topic}>
            <summary>
              {text(`${topic}.question`)}

              <PlusIcon aria-hidden="true" />
            </summary>

            <p>{text(`${topic}.answer`)}</p>
          </details>
        ))}
      </div>
    </Section>
  )
}
