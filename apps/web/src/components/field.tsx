import { useTranslations } from 'next-intl'
import { useId, type ReactNode } from 'react'

import styles from './field.module.css'

export type FieldTexts = {
  label: string
  isOptional?: boolean
  hint?: string
  problem?: string
}

type FieldInput = {
  id: string
  'aria-describedby': string | undefined
  'aria-invalid': boolean
}

type FieldProps = FieldTexts & {
  children: (input: FieldInput) => ReactNode
}

export function Field({ label, isOptional = false, hint, problem, children }: FieldProps) {
  const text = useTranslations('shared')
  const id = useId()
  const hintId = `${id}hint`
  const problemId = `${id}problem`
  const descriptions = [hint && hintId, problem && problemId].filter(Boolean)

  return (
    <div>
      <div className={styles.head}>
        <label className={styles.label} htmlFor={id}>
          {label}

          {isOptional && <span className={styles.note}>{text('optional')}</span>}
        </label>

        {hint && (
          <p id={hintId} className={styles.hint}>
            {hint}
          </p>
        )}
      </div>

      {children({
        id,
        'aria-describedby': descriptions.join(' ') || undefined,
        'aria-invalid': Boolean(problem),
      })}

      {problem && (
        <p id={problemId} className={styles.problem} role="alert">
          {problem}
        </p>
      )}
    </div>
  )
}
