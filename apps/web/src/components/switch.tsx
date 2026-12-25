'use client'

import { Switch as Parts } from '@base-ui/react/switch'
import { useId } from 'react'

import styles from './switch.module.css'

type SwitchProps = {
  label: string
  description?: string
  isOn: boolean
  onChange: (isOn: boolean) => void
  isDisabled?: boolean
}

export function Switch({ label, description, isOn, onChange, isDisabled = false }: SwitchProps) {
  const id = useId()
  const labelId = `${id}label`
  const descriptionId = `${id}description`

  return (
    <label className={styles.row}>
      <Parts.Root
        className={styles.track}
        checked={isOn}
        disabled={isDisabled}
        aria-labelledby={labelId}
        aria-describedby={description && descriptionId}
        onCheckedChange={(isOnNow) => onChange(isOnNow)}
      >
        <Parts.Thumb className={styles.thumb} />
      </Parts.Root>

      <span>
        <span id={labelId} className={styles.label}>
          {label}
        </span>

        {description && (
          <span id={descriptionId} className={styles.description}>
            {description}
          </span>
        )}
      </span>
    </label>
  )
}
