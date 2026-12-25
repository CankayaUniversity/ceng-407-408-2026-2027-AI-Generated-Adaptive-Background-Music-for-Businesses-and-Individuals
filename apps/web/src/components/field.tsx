import { useTranslations } from 'next-intl'
import { useId, type ReactNode } from 'react'

import styles from './field.module.css'
import hidden from './hidden.module.css'

export type FieldTexts = {
  label: string
  hideLabel?: boolean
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

export function Field({
  label,
  hideLabel,
  isOptional = false,
  hint,
  problem,
  children,
}: FieldProps) {
  const text = useTranslations('shared')
  const id = useId()
  const hintId = `${id}hint`
  const problemId = `${id}problem`
  const descriptions = [hint && hintId, problem && problemId].filter(Boolean)

  const help = hint && (
    <p id={hintId} className={hideLabel ? styles.below : styles.hint}>
      {hint}
    </p>
  )

  return (
    <div>
      <div className={hideLabel ? hidden.text : styles.head}>
        <label className={styles.label} htmlFor={id}>
          {label}

          {isOptional && <span className={styles.note}>{text('optional')}</span>}
        </label>

        {!hideLabel && help}
      </div>

      {children({
        id,
        'aria-describedby': descriptions.join(' ') || undefined,
        'aria-invalid': Boolean(problem),
      })}

      {hideLabel && help}

      {problem && (
        <p id={problemId} className={styles.problem} role="alert">
          {problem}
        </p>
      )}
    </div>
  )
}
