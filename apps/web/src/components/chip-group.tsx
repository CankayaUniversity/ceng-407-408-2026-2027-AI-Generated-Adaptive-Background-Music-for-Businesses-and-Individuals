import { clsx } from 'clsx'
import { useId } from 'react'

import styles from './chip-group.module.css'
import hidden from './hidden.module.css'
import { useCenteredChoice } from './use-centered-choice'

export type ChipChoice<Value extends string> = {
  value: Value
  label: string
}

type ChipGroupProps<Value extends string> = {
  label: string
  isFilter?: boolean
  type: 'checkbox' | 'radio'
  choices: ChipChoice<Value>[]
  chosen: Value[]
  onChange: (value: Value, isChosen: boolean) => void
}

export function ChipGroup<Value extends string>({
  label,
  isFilter = false,
  type,
  choices,
  chosen,
  onChange,
}: ChipGroupProps<Value>) {
  const name = useId()
  const row = useCenteredChoice(isFilter ? chosen[0] : undefined)

  return (
    <fieldset className={clsx(styles.group, isFilter && styles.oneRow)}>
      <legend className={isFilter ? hidden.text : styles.label}>{label}</legend>

      <div ref={row} className={styles.chips}>
        {choices.map((choice) => (
          <label key={choice.value} className={styles.chip}>
            <input
              className={styles.input}
              type={type}
              name={name}
              checked={chosen.includes(choice.value)}
              onChange={(event) => onChange(choice.value, event.target.checked)}
            />

            {choice.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
