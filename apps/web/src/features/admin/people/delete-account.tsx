import { useTranslations } from 'next-intl'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

type DeleteAccountProps = {
  account: Schema<'Account'>
  isOpen: boolean
  onClose: () => void
}

export function DeleteAccount({ account, isOpen, onClose }: DeleteAccountProps) {
  const text = useTranslations('admin.people')
  const shared = useTranslations('shared')
  const { showMessage, showProblem } = useMessages()
  const { id, name } = account

  const deletion = api.useMutation('delete', '/api/admin/accounts/{account_id}', {
    onSuccess: () => {
      onClose()
      showMessage(text('wasDeleted', { name }))
    },
    onError: showProblem,
  })

  return (
    <ConfirmDialog
      title={text('deleteTitle', { name })}
      description={text('deleteDescription')}
      action={shared('deleteAccount')}
      isDangerous
      isWaiting={deletion.isPending}
      isOpen={isOpen}
      onOpenChange={onClose}
      onConfirm={() => deletion.mutate({ params: { path: { account_id: id } } })}
    />
  )
}
