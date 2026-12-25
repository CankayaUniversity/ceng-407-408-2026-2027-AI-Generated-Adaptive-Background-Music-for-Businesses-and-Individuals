'use client'

import { Drawer as Parts } from '@base-ui/react/drawer'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import type { ReactElement, ReactNode } from 'react'

import styles from './drawer.module.css'
import { IconButton } from './icon-button'

type DrawerProps = {
  title: string
  trigger?: ReactElement
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  children: ReactNode
}

export function Drawer({ title, trigger, isOpen, onOpenChange, children }: DrawerProps) {
  const text = useTranslations('shared')

  return (
    <Parts.Root open={isOpen} onOpenChange={(isOpenNow) => onOpenChange(isOpenNow)}>
      {trigger && <Parts.Trigger render={trigger} />}

      <Parts.Portal>
        <Parts.Backdrop className={styles.backdrop} />

        <Parts.Viewport className={styles.viewport}>
          <Parts.Popup className={styles.drawer}>
            <div className={styles.handle} />

            <Parts.Content className={styles.content}>
              <Parts.Title className={styles.title}>{title}</Parts.Title>

              <div className={styles.body}>{children}</div>

              <div className={styles.close}>
                <Parts.Close render={<IconButton label={text('closeWindow')} Icon={XMarkIcon} />} />
              </div>
            </Parts.Content>
          </Parts.Popup>
        </Parts.Viewport>
      </Parts.Portal>
    </Parts.Root>
  )
}
