import type { ReactNode } from 'react'

import { Cover } from '@/components/cover'
import type { Schema } from '@/lib/api/schema-type'

import styles from './song-status-row.module.css'

type SongStatusRowProps = {
  title: string
  status: Schema<'SongStatus'>
  details: string
  actions: ReactNode
  children?: ReactNode
}

export function SongStatusRow({ title, status, details, actions, children }: SongStatusRowProps) {
  return (
    <div className={styles.row}>
      <Cover
        song={{ ...status, genre: status.genre ?? 'ambient' }}
        isLive={status.state === 'working'}
      />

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
