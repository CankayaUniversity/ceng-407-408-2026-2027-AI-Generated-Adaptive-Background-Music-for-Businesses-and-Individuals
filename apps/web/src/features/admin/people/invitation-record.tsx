import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { RecordRow } from '../parts/record-row'
import { useAdminFormats } from '../use-admin-formats'

export function InvitationRecord({ invitation }: { invitation: Schema<'Invitation'> }) {
  const text = useTranslations('admin')
  const { writeDay } = useAdminFormats()
  const [isAsking, setIsAsking] = useState(false)
  const { showMessage, showProblem } = useMessages()
  const { id, email, role, ends_at: endsAt } = invitation

  const withdrawal = api.useMutation('delete', '/api/admin/invitations/{invitation_id}', {
    onSuccess: () => {
      setIsAsking(false)
      showMessage(text('invitations.withdrawn'))
    },
    onError: showProblem,
  })

  return (
    <RecordRow
      title={email}
      details={[text(`roles.${role}`), text('invitations.ends', { day: writeDay(endsAt) })]}
      actions={<Button onClick={() => setIsAsking(true)}>{text('invitations.withdraw')}</Button>}
    >
      <ConfirmDialog
        title={text('invitations.withdrawTitle', { email })}
        description={text('invitations.withdrawDescription')}
        action={text('invitations.withdraw')}
        isDangerous
        isWaiting={withdrawal.isPending}
        isOpen={isAsking}
        onOpenChange={setIsAsking}
        onConfirm={() => withdrawal.mutate({ params: { path: { invitation_id: id } } })}
      />
    </RecordRow>
  )
}
