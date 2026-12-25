'use client'

import { Select as Parts } from '@base-ui/react/select'
import { CheckIcon, ChevronUpDownIcon } from '@heroicons/react/24/outline'

import entries from './entries.module.css'
import popup from './popup.module.css'
import styles from './select.module.css'

type SelectProps<Value extends string> = {
  label: string
  choices: { value: Value; label: string }[]
  value: Value
  onChange: (value: Value) => void
  isDisabled?: boolean
}

export function Select<Value extends string>({
  label,
  choices,
  value,
  onChange,
  isDisabled = false,
}: SelectProps<Value>) {
  return (
    <div>
      <Parts.Root
        items={choices}
        value={value}
        disabled={isDisabled}
        onValueChange={(chosen) => chosen !== null && onChange(chosen)}
      >
        <Parts.Label className={styles.label}>{label}</Parts.Label>

        <Parts.Trigger className={styles.trigger}>
          <Parts.Value className={styles.value} />

          <ChevronUpDownIcon aria-hidden="true" />
        </Parts.Trigger>

        <Parts.Portal>
          <Parts.Positioner
            className={popup.layer}
            alignItemWithTrigger={false}
            sideOffset={6}
            collisionPadding={12}
          >
            <Parts.Popup className={entries.entries}>
              {choices.map((choice) => (
                <Parts.Item key={choice.value} className={entries.entry} value={choice.value}>
                  <Parts.ItemText>{choice.label}</Parts.ItemText>

                  <Parts.ItemIndicator className={styles.chosen}>
                    <CheckIcon aria-hidden="true" />
                  </Parts.ItemIndicator>
                </Parts.Item>
              ))}
            </Parts.Popup>
          </Parts.Positioner>
        </Parts.Portal>
      </Parts.Root>
    </div>
  )
}
