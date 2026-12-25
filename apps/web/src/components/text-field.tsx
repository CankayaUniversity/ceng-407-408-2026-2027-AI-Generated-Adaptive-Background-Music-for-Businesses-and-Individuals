import type { ComponentProps, ReactNode } from 'react'

import { Field, type FieldTexts } from './field'
import styles from './field.module.css'

type InputProps = Omit<
  ComponentProps<'input'>,
  'className' | 'id' | 'onChange' | 'placeholder' | 'value'
>

export type TextFieldProps = FieldTexts &
  InputProps & {
    example?: string
    value: string
    onChange: (value: string) => void
    end?: ReactNode
  }

export function TextField({
  label,
  hideLabel,
  isOptional,
  hint,
  problem,
  example,
  onChange,
  end,
  ...input
}: TextFieldProps) {
  return (
    <Field
      label={label}
      hideLabel={hideLabel}
      isOptional={isOptional}
      hint={hint}
      problem={problem}
    >
      {(field) => (
        <div className={styles.line}>
          <input
            type="text"
            {...input}
            {...field}
            className={styles.input}
            placeholder={example}
            onChange={(event) => onChange(event.target.value)}
          />

          {end}
        </div>
      )}
    </Field>
  )
}
