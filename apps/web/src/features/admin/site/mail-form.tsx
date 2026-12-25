import { useTranslations } from 'next-intl'

import { useMessages } from '@/components/use-messages'
import { WindowForm } from '@/components/windows/window-form'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { useDraft } from '@/lib/use-draft'

import { MailActions } from './mail-actions'
import { needsPassword, readMailFields, writeMailAccount } from './mail-fields'
import { MailLogin } from './mail-login'
import { MailServer } from './mail-server'

export function MailForm({ saved }: { saved: Schema<'SavedMailAccount'> | null }) {
  const text = useTranslations('admin.mail')
  const { fields, isChanged, change } = useDraft(saved, readMailFields)
  const { showMessage, showProblem } = useMessages()

  const mail = api.useMutation('put', '/api/admin/mail', {
    onSuccess: () => showMessage(text('saved')),
    onError: showProblem,
  })

  return (
    <WindowForm onSend={() => mail.mutate({ body: writeMailAccount(fields) })}>
      <MailServer fields={fields} onChange={change} />

      <MailLogin
        saved={saved}
        isPasswordNeeded={needsPassword(saved, fields)}
        fields={fields}
        onChange={change}
      />

      <MailActions isSaved={saved !== null} isChanged={isChanged} isWaiting={mail.isPending} />
    </WindowForm>
  )
}
