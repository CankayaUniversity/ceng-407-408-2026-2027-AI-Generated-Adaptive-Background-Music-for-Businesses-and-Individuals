import { useId, type ReactNode } from 'react'

import styles from './consent.module.css'

type ConsentProps = {
  isGiven: boolean
  onChange: (isGiven: boolean) => void
  problem: string | undefined
  children: ReactNode
}

export function Consent({ isGiven, onChange, problem, children }: ConsentProps) {
  const problemId = useId()

  return (
    <div>
      <label className={styles.row}>
        <input
          className={styles.box}
          type="checkbox"
          checked={isGiven}
          aria-invalid={Boolean(problem)}
          aria-describedby={problem && problemId}
          onChange={(event) => onChange(event.target.checked)}
        />

        <span>{children}</span>
      </label>

      {problem && (
        <p id={problemId} className={styles.problem} role="alert">
          {problem}
        </p>
      )}
    </div>
  )
}
