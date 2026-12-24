import {
  HeartIcon,
  MicrophoneIcon,
  MusicalNoteIcon,
  RadioIcon,
  SpeakerWaveIcon,
  UserIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import styles from './profile-cover.module.css'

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

export function ProfileCover() {
  const text = useTranslations('pages')

  return (
    <header className={styles.header}>
      <div className={styles.cover} aria-hidden="true">
        {decorations.map((Icon, position) => (
          <Icon key={position} className={styles.decoration} />
        ))}
      </div>

      <div className={styles.identity}>
        <span className={styles.avatar} aria-hidden="true">
          <UserIcon />
        </span>

        <h1 className={styles.name}>{text('profile')}</h1>
      </div>
    </header>
  )
}
