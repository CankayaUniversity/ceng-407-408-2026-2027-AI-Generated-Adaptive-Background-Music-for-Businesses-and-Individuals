import {
  HeartIcon,
  MicrophoneIcon,
  MusicalNoteIcon,
  PlayCircleIcon,
  QueueListIcon,
  RadioIcon,
  SpeakerWaveIcon,
} from '@heroicons/react/24/outline'
import { clsx } from 'clsx'

import styles from './music-pattern.module.css'

const decorations = [
  { Icon: MusicalNoteIcon, size: 'medium' },
  { Icon: PlayCircleIcon, size: 'small' },
  { Icon: RadioIcon, size: 'small' },
  { Icon: SpeakerWaveIcon, size: 'large' },
  { Icon: HeartIcon, size: 'small' },
  { Icon: MicrophoneIcon, size: 'medium' },
  { Icon: MusicalNoteIcon, size: 'small' },
  { Icon: MusicalNoteIcon, size: 'large' },
  { Icon: QueueListIcon, size: 'small' },
  { Icon: PlayCircleIcon, size: 'small' },
  { Icon: RadioIcon, size: 'medium' },
  { Icon: MusicalNoteIcon, size: 'medium' },
  { Icon: HeartIcon, size: 'small' },
  { Icon: MicrophoneIcon, size: 'small' },
  { Icon: SpeakerWaveIcon, size: 'large' },
  { Icon: MusicalNoteIcon, size: 'small' },
  { Icon: QueueListIcon, size: 'small' },
] as const

export function MusicPattern({ aroundText = false }: { aroundText?: boolean }) {
  return (
    <div className={clsx(styles.pattern, aroundText && styles.aroundText)} aria-hidden="true">
      {decorations.map(({ Icon, size }, position) => (
        <Icon key={position} className={clsx(styles.decoration, styles[size])} />
      ))}
    </div>
  )
}
