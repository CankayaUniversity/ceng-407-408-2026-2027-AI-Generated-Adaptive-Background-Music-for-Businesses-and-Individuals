import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { ChipGroup } from '@/components/chip-group'
import { DialogActions } from '@/components/dialog-actions'
import { useMessages } from '@/components/use-messages'
import { WindowForm } from '@/components/windows/window-form'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { useRoleChoices } from './roles'

type ChangeRoleProps = {
  account: Schema<'Account'>
  onDone: () => void
}

export function ChangeRole({ account, onDone }: ChangeRoleProps) {
  const text = useTranslations('admin')
  const shared = useTranslations('shared')
  const [role, setRole] = useState(account.role)
  const { showMessage, showProblem } = useMessages()

  const change = api.useMutation('put', '/api/admin/accounts/{account_id}/role', {
    onSuccess: () => {
      onDone()

      showMessage(text('people.roleChanged', { name: account.name, role: text(`roles.${role}`) }))
    },
    onError: showProblem,
  })

  return (
    <WindowForm
      onSend={() => change.mutate({ params: { path: { account_id: account.id } }, body: { role } })}
    >
      <ChipGroup
        label={text('people.role')}
        type="radio"
        choices={useRoleChoices()}
        chosen={[role]}
        onChange={setRole}
      />

      <DialogActions>
        <Button type="submit" look="primary" disabled={role === account.role || change.isPending}>
          {shared('save')}
        </Button>
      </DialogActions>
    </WindowForm>
  )
}
