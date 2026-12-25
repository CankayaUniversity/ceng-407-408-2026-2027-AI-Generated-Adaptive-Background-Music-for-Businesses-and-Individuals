import type { ReactNode } from 'react'

import styles from './record-row.module.css'

type RecordRowProps = {
  title: ReactNode
  state?: ReactNode
  details: (string | null)[]
  actions?: ReactNode
  children?: ReactNode
}

export function RecordRow({ title, state, details, actions, children }: RecordRowProps) {
  return (
    <li className={styles.record}>
      <div className={styles.head}>
        <div className={styles.texts}>
          <div className={styles.titleLine}>
            <p className={styles.title}>{title}</p>

            {state}
          </div>

          <p className={styles.details}>
            {details.map(
              (detail, place) => detail !== null && <span key={place}>{`${detail} `}</span>,
            )}
          </p>
        </div>

        {actions}
      </div>

      {children}
    </li>
  )
}
