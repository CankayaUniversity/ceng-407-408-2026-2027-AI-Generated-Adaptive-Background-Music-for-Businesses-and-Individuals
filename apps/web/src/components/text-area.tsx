import { Field, type FieldTexts } from './field'
import styles from './text-area.module.css'
import { useEarlyText } from './use-early-text'

type TextAreaProps = FieldTexts & {
  example?: string
  longest: number
  value: string
  onChange: (value: string) => void
}

export function TextArea({ example, longest, value, onChange, ...texts }: TextAreaProps) {
  const element = useEarlyText<HTMLTextAreaElement>(value, onChange)

  return (
    <Field {...texts}>
      {(field) => (
        <div className={styles.field}>
          <textarea
            {...field}
            ref={element}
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
