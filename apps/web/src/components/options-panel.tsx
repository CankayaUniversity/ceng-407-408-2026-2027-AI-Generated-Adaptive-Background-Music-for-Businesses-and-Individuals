'use client'

import { Popover as Parts } from '@base-ui/react/popover'
import { AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { useIsPhone } from '@/lib/use-is-phone'

import { Button } from './button'
import { Drawer } from './drawer'
import styles from './options-panel.module.css'
import popup from './popup.module.css'

export function OptionsPanel({ children }: { children: ReactNode }) {
  const text = useTranslations('shared')
  const isPhone = useIsPhone()
  const [isOpen, setIsOpen] = useState(false)

  const options = <div className={styles.options}>{children}</div>

  const trigger = (
    <Button>
      <AdjustmentsHorizontalIcon aria-hidden="true" />

      {text('options')}
    </Button>
  )

  if (isPhone) {
    return (
      <Drawer title={text('options')} trigger={trigger} isOpen={isOpen} onOpenChange={setIsOpen}>
        {options}
      </Drawer>
    )
  }

  return (
    <Parts.Root open={isOpen} onOpenChange={(isOpenNow) => setIsOpen(isOpenNow)}>
      <Parts.Trigger render={trigger} />

      <Parts.Portal>
        <Parts.Positioner className={popup.layer} align="end" sideOffset={6} collisionPadding={12}>
          <Parts.Popup className={styles.popup} aria-label={text('options')}>
            {options}
          </Parts.Popup>
        </Parts.Positioner>
      </Parts.Portal>
    </Parts.Root>
  )
}
