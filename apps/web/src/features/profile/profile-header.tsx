import {
  HeartIcon,
  MicrophoneIcon,
  MusicalNoteIcon,
  RadioIcon,
  SpeakerWaveIcon,
  UserIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import styles from './profile-header.module.css'

const decorations = [
  MusicalNoteIcon,
  MicrophoneIcon,
  HeartIcon,
  RadioIcon,
  SpeakerWaveIcon,
  MusicalNoteIcon,
  RadioIcon,
  HeartIcon,
]

export function ProfileHeader() {
  const text = useTranslations('pages')

  return (
    <header className={styles.header}>
      <div className={styles.decorations} aria-hidden="true">
        {decorations.map((Icon, position) => (
          <Icon key={position} className={styles.decoration} />
        ))}
      </div>

      <span className={styles.avatar} aria-hidden="true">
        <UserIcon />
      </span>

      <h1 className={styles.name}>{text('profile')}</h1>
    </header>
  )
}
