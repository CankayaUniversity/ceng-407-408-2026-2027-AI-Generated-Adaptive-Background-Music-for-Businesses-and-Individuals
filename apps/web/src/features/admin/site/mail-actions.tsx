import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import { useMe } from '@/lib/session/session-provider'

import { FormActions } from '../parts/form-actions'

type MailActionsProps = {
  isSaved: boolean
  isChanged: boolean
  isWaiting: boolean
}

export function MailActions({ isSaved, isChanged, isWaiting }: MailActionsProps) {
  const text = useTranslations('admin.mail')
  const setup = useTranslations('admin.setup')
  const shared = useTranslations('shared')
  const email = useMe()?.email ?? ''
  const canTest = isSaved && !isChanged
  const { showMessage, showProblem } = useMessages()

  const test = api.useMutation('post', '/api/admin/mail/test', {
    onSuccess: () => showMessage(text('tested', { email })),
    onError: showProblem,
  })

  return (
    <FormActions note={canTest ? undefined : setup('testFirst')}>
      <Button type="submit" look="primary" disabled={!isChanged || isWaiting}>
        {shared('save')}
      </Button>

      <Button disabled={!canTest || test.isPending} onClick={() => test.mutate({})}>
        {text('test')}
      </Button>
    </FormActions>
  )
}
