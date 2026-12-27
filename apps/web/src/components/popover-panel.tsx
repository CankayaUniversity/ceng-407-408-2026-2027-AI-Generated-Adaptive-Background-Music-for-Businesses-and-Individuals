'use client'

import { Popover } from '@base-ui/react/popover'
import { useState, type ReactElement, type ReactNode } from 'react'

import { usePhoneLayout } from '@/lib/use-is-phone'

import { Drawer } from './drawer'
import styles from './popover-panel.module.css'
import popup from './popup.module.css'

type PopoverPanelProps = {
  title: string
  trigger: ReactElement
  children: (close: () => void) => ReactNode
}

export function PopoverPanel({ title, trigger, children }: PopoverPanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const isPhone = usePhoneLayout()
  const content = children(() => setIsOpen(false))

  if (isPhone) {
    return (
      <Drawer title={title} trigger={trigger} isOpen={isOpen} onOpenChange={setIsOpen}>
        {content}
      </Drawer>
    )
  }

  return (
    <Popover.Root open={isOpen} onOpenChange={(isOpenNow) => setIsOpen(isOpenNow)}>
      <Popover.Trigger render={trigger} disabled={isPhone === undefined} />

      <Popover.Portal>
        <Popover.Positioner
          className={popup.layer}
          align="end"
          sideOffset={8}
          collisionPadding={12}
        >
          <Popover.Popup className={styles.panel} aria-label={title}>
            {content}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
