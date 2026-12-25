import { clsx } from 'clsx'
import { useId, type ReactNode } from 'react'

import styles from './choice-group.module.css'
import hidden from './hidden.module.css'

type Choice<Value extends string> = {
  value: Value
  label: string
  icon?: ReactNode
}

type ChoiceGroupProps<Value extends string> = {
  label: string
  look: 'segments' | 'tabs'
  choices: Choice<Value>[]
  value: Value
  onChange: (value: Value) => void
}

export function ChoiceGroup<Value extends string>({
  label,
  look,
  choices,
  value,
  onChange,
}: ChoiceGroupProps<Value>) {
  const name = useId()

  return (
    <fieldset className={clsx(styles.group, styles[look])}>
      <legend className={look === 'tabs' ? hidden.text : styles.label}>{label}</legend>

      <div className={styles.choices}>
        {choices.map((choice) => (
          <label key={choice.value} className={styles.choice}>
            <input
              className={styles.input}
              type="radio"
              name={name}
              checked={choice.value === value}
              onChange={() => onChange(choice.value)}
            />

            {choice.icon}

            {choice.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
