'use client'

import { AlertDialog } from '@base-ui/react/alert-dialog'

import { Button } from './button'
import { DialogActions } from './dialog-actions'
import { DialogWindow } from './dialog-window'

type ConfirmDialogProps = {
  title: string
  description: string
  action: string
  isDangerous?: boolean
  isWaiting?: boolean
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onConfirm: () => void
}

export function ConfirmDialog({
  title,
  description,
  action,
  isDangerous = false,
  isWaiting = false,
  isOpen,
  onOpenChange,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={isOpen} onOpenChange={(isOpenNow) => onOpenChange(isOpenNow)}>
      <DialogWindow title={title} description={description}>
        <DialogActions>
          <Button
            look={isDangerous ? 'danger' : 'primary'}
            disabled={isWaiting}
            onClick={onConfirm}
          >
            {action}
          </Button>
        </DialogActions>
      </DialogWindow>
    </AlertDialog.Root>
  )
}
