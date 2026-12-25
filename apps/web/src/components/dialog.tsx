'use client'

import { Dialog as Parts } from '@base-ui/react/dialog'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { DialogWindow } from './dialog-window'
import { IconButton } from './icon-button'

type DialogProps = {
  title: string
  description?: string
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  children: ReactNode
}

export function Dialog({ title, description, isOpen, onOpenChange, children }: DialogProps) {
  const text = useTranslations('shared')

  return (
    <Parts.Root open={isOpen} onOpenChange={(isOpenNow) => onOpenChange(isOpenNow)}>
      <DialogWindow
        title={title}
        description={description}
        close={<Parts.Close render={<IconButton label={text('closeWindow')} Icon={XMarkIcon} />} />}
      >
        {children}
      </DialogWindow>
    </Parts.Root>
  )
}
