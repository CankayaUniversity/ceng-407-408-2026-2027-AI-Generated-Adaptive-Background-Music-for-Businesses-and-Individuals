import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { Select } from '@/components/select'
import { TextField } from '@/components/text-field'
import { useMessages } from '@/components/use-messages'
import { WindowForm } from '@/components/windows/window-form'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { FormActions } from '../parts/form-actions'

import { useRoleChoices } from './roles'

type InvitePersonProps = {
  onMade: (invitation: Schema<'MadeInvitation'>) => void
}

export function InvitePerson({ onMade }: InvitePersonProps) {
  const text = useTranslations()
  const roles = useRoleChoices()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Schema<'Role'>>('user')
  const { showProblem } = useMessages()

  const invitation = api.useMutation('post', '/api/admin/invitations', {
    onSuccess: (made) => {
      setEmail('')
      setRole('user')
      onMade(made)
    },
    onError: showProblem,
  })

  return (
    <WindowForm onSend={() => invitation.mutate({ body: { email: email.trim(), role } })}>
      <TextField
        label={text('shared.email')}
        type="email"
        required
        autoComplete="off"
        value={email}
        onChange={setEmail}
      />

      <Select label={text('admin.people.role')} choices={roles} value={role} onChange={setRole} />

      <FormActions>
        <Button type="submit" look="primary" disabled={email.trim() === '' || invitation.isPending}>
          {text('admin.invitations.send')}
        </Button>
      </FormActions>
    </WindowForm>
  )
}
