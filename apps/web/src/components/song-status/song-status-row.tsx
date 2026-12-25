import type { ReactNode } from 'react'

import { Cover } from '@/components/cover'
import type { Mood } from '@/lib/mood'

import styles from './song-status-row.module.css'

type SongStatusRowProps = {
  title: string
  mood: Mood
  details: string
  actions: ReactNode
  children?: ReactNode
}

export function SongStatusRow({ title, mood, details, actions, children }: SongStatusRowProps) {
  return (
    <div className={styles.row}>
      <Cover mood={mood} />

      <div>
        <p className={styles.title}>{title}</p>

        <p className={styles.details} role="status">
          {details}
        </p>
      </div>

      <div className={styles.actions}>{actions}</div>

      {children}
    </div>
  )
}
