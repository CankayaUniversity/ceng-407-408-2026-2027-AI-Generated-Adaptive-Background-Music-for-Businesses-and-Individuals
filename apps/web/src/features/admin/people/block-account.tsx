import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { DialogActions } from '@/components/dialog-actions'
import { TextArea } from '@/components/text-area'
import { useMessages } from '@/components/use-messages'
import { WindowForm } from '@/components/windows/window-form'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { longestBlockReason } from '@/lib/limits'

type BlockAccountProps = {
  account: Schema<'Account'>
  onDone: () => void
}

export function BlockAccount({ account, onDone }: BlockAccountProps) {
  const text = useTranslations('admin.people')
  const [entry, setEntry] = useState('')
  const { showMessage, showProblem } = useMessages()
  const reason = entry.trim()

  const block = api.useMutation('put', '/api/admin/accounts/{account_id}/block', {
    onSuccess: () => {
      onDone()
      showMessage(text('wasBlocked', { name: account.name }))
    },
    onError: showProblem,
  })

  return (
    <WindowForm
      onSend={() =>
        block.mutate({ params: { path: { account_id: account.id } }, body: { reason } })
      }
    >
      <TextArea
        label={text('reason')}
        longest={longestBlockReason}
        value={entry}
        onChange={setEntry}
      />

      <DialogActions>
        <Button type="submit" look="danger" disabled={reason === '' || block.isPending}>
          {text('block')}
        </Button>
      </DialogActions>
    </WindowForm>
  )
}
