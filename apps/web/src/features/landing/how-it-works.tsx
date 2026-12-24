import { CameraIcon, FaceSmileIcon, MusicalNoteIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import styles from './how-it-works.module.css'
import { Section } from './section'

const steps = [
  { name: 'photo', Icon: CameraIcon },
  { name: 'mood', Icon: FaceSmileIcon },
  { name: 'music', Icon: MusicalNoteIcon },
] as const

export function HowItWorks() {
  const text = useTranslations('landing.steps')

  return (
    <Section id="how" title={text('title')}>
      <ol className={styles.steps}>
        {steps.map(({ name, Icon }) => (
          <li key={name} className={styles.step}>
            <Icon className={styles.icon} aria-hidden="true" />

            <h3 className={styles.name}>{text(`${name}.title`)}</h3>

            <p className={styles.description}>{text(`${name}.description`)}</p>
          </li>
        ))}
      </ol>
    </Section>
  )
}
