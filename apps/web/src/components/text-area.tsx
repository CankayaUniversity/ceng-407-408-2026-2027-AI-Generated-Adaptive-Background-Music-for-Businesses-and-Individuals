import { useId } from 'react'

import styles from './text-area.module.css'

type TextAreaProps = {
  label: string
  note?: string
  example: string
  longest: number
  value: string
  onChange: (value: string) => void
}

export function TextArea({ label, note, example, longest, value, onChange }: TextAreaProps) {
  const id = useId()

  return (
    <div>
      <label className={styles.label} htmlFor={id}>
        {label}

        {note && <span className={styles.note}>{note}</span>}
      </label>

      <div className={styles.field}>
        <textarea
          id={id}
          className={styles.input}
          rows={3}
          maxLength={longest}
          placeholder={example}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />

        <span className={styles.count} aria-hidden="true">
          {`${value.length}/${longest}`}
        </span>
      </div>
    </div>
  )
}
