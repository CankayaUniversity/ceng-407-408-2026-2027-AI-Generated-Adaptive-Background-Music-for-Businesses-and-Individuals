'use client'

import { Dialog } from '@base-ui/react/dialog'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { Button } from './button'
import styles from './dialog-actions.module.css'

type DialogActionsProps = {
  leave?: 'cancel' | 'done'
  children: ReactNode
}

export function DialogActions({ leave = 'cancel', children }: DialogActionsProps) {
  const text = useTranslations('shared')

  return (
    <div className={styles.actions}>
      <Dialog.Close render={<Button look="quiet" />}>{text(leave)}</Dialog.Close>

      {children}
    </div>
  )
}
