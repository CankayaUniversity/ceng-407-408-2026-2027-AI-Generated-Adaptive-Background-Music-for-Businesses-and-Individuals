import { useTranslations } from 'next-intl'

import { Dialog } from '@/components/dialog'
import type { Schema } from '@/lib/api/schema-type'

import { BlockAccount } from './block-account'
import { ChangeRole } from './change-role'
import { DeleteAccount } from './delete-account'

export type AccountWindow = {
  name: 'block' | 'delete' | 'role'
  account: Schema<'Account'>
  isOpen: boolean
}

type AccountWindowsProps = {
  window: AccountWindow | null
  onClose: () => void
}

export function AccountWindows({ window, onClose }: AccountWindowsProps) {
  const text = useTranslations('admin.people')

  if (!window) {
    return null
  }

  const { account, name: openName, isOpen } = window
  const { name } = account

  return (
    <>
      <Dialog
        title={text('roleTitle', { name })}
        description={text('roleDescription')}
        isOpen={isOpen && openName === 'role'}
        onOpenChange={onClose}
      >
        <ChangeRole account={account} onDone={onClose} />
      </Dialog>

      <Dialog
        title={text('blockTitle', { name })}
        description={text('blockDescription')}
        isOpen={isOpen && openName === 'block'}
        onOpenChange={onClose}
      >
        <BlockAccount account={account} onDone={onClose} />
      </Dialog>

      <DeleteAccount account={account} isOpen={isOpen && openName === 'delete'} onClose={onClose} />
    </>
  )
}
