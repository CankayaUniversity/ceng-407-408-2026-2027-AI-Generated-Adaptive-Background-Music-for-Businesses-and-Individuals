import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { useMessages } from '@/components/use-messages'
import { writeAccountsAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { useMe } from '@/lib/session/session-provider'

import { FormActions } from '../parts/form-actions'

export function ReportActions({ report }: { report: Schema<'Report'> }) {
  const text = useTranslations('admin.reports')
  const isAdmin = useMe()?.role === 'admin'
  const { showMessage, showProblem } = useMessages()
  const [isHiding, setIsHiding] = useState(false)
  const { id, kind, person } = report
  const isQuestion = kind === 'question'

  const decision = api.useMutation('post', '/api/reports/{report_id}/decision', {
    onSuccess: (_, { body }) => {
      const kept = isQuestion ? 'closed' : 'kept'

      showMessage(text(body.decision === 'hide' ? 'hidden' : kept))
    },
    onError: (problem) => {
      setIsHiding(false)
      showProblem(problem)
    },
  })

  const decide = (choice: Schema<'ReportDecision'>) =>
    decision.mutate({ params: { path: { report_id: id } }, body: { decision: choice } })

  if (kind === 'person' && !isAdmin) {
    return <p>{text('onlyAdmin')}</p>
  }

  return (
    <FormActions>
      <Button disabled={decision.isPending} onClick={() => decide('keep')}>
        {text(isQuestion ? 'close' : 'keep')}
      </Button>

      {(kind === 'song' || kind === 'playlist') && (
        <>
          <Button look="danger" disabled={decision.isPending} onClick={() => setIsHiding(true)}>
            {text('hide')}
          </Button>

          <ConfirmDialog
            title={text('hideTitle')}
            description={text('hideDescription')}
            action={text('hide')}
            isDangerous
            isWaiting={decision.isPending}
            isOpen={isHiding}
            onOpenChange={setIsHiding}
            onConfirm={() => decide('hide')}
          />
        </>
      )}

      {isAdmin && person && (
        <ButtonLink href={writeAccountsAddress(person.username)}>{text('findPerson')}</ButtonLink>
      )}
    </FormActions>
  )
}
