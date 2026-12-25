import { Field, type FieldTexts } from './field'
import styles from './text-area.module.css'

type TextAreaProps = FieldTexts & {
  example?: string
  longest: number
  value: string
  onChange: (value: string) => void
}

export function TextArea({ example, longest, value, onChange, ...texts }: TextAreaProps) {
  return (
    <Field {...texts}>
      {(field) => (
        <div className={styles.field}>
          <textarea
            {...field}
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
      )}
    </Field>
  )
}
