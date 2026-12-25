'use client'

import { Tooltip as Parts } from '@base-ui/react/tooltip'
import type { ReactElement } from 'react'

import styles from './tooltip.module.css'

type TooltipProps = {
  text: string
  children: ReactElement
}

export function Tooltip({ text, children }: TooltipProps) {
  return (
    <Parts.Root>
      <Parts.Trigger render={children} />

      <Parts.Portal>
        <Parts.Positioner className={styles.layer} sideOffset={6}>
          <Parts.Popup className={styles.tooltip}>{text}</Parts.Popup>
        </Parts.Positioner>
      </Parts.Portal>
    </Parts.Root>
  )
}
