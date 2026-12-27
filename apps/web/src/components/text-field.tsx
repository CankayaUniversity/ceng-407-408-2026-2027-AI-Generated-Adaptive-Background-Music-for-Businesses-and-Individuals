import type { ComponentProps, ReactNode } from 'react'

import { Field, type FieldTexts } from './field'
import styles from './field.module.css'
import { useEarlyText } from './use-early-text'

type InputProps = Omit<
  ComponentProps<'input'>,
  'className' | 'id' | 'onChange' | 'placeholder' | 'ref' | 'value'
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
  value,
  onChange,
  end,
  ...input
}: TextFieldProps) {
  const element = useEarlyText<HTMLInputElement>(value, onChange)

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
            ref={element}
            className={styles.input}
            placeholder={example}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />

          {end}
        </div>
      )}
    </Field>
  )
}
