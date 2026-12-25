import { CameraIcon, FaceSmileIcon, MusicalNoteIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import styles from './three-steps.module.css'

const steps = [
  { name: 'photo', Icon: CameraIcon },
  { name: 'mood', Icon: FaceSmileIcon },
  { name: 'music', Icon: MusicalNoteIcon },
] as const

export function ThreeSteps() {
  const text = useTranslations('steps')

  return (
    <ol className={styles.steps}>
      {steps.map(({ name, Icon }) => (
        <li key={name} className={styles.step}>
          <Icon className={styles.icon} aria-hidden="true" />

          <h3 className={styles.name}>{text(`${name}.title`)}</h3>

          <p className={styles.description}>{text(`${name}.description`)}</p>
        </li>
      ))}
    </ol>
  )
}
