import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { useMe } from '@/lib/session/session-provider'

import { useAdminAddress } from '../navigation/use-admin-address'
import { FormActions } from '../parts/form-actions'

export function ReportActions({ report }: { report: Schema<'Report'> }) {
  const text = useTranslations('admin.reports')
  const isAdmin = useMe()?.role === 'admin'
  const writeAddress = useAdminAddress()
  const { showMessage, showProblem } = useMessages()
  const [isConfirming, setIsConfirming] = useState(false)
  const { id, kind, person } = report
  const isQuestion = kind === 'question'
  const isHidden = report.decision === 'hide'
  const action = isHidden ? 'show' : 'hide'

  const decision = api.useMutation('post', '/api/reports/{report_id}/decision', {
    onSuccess: (_, { body }) => {
      setIsConfirming(false)

      switch (body.decision) {
        case 'keep':
          return showMessage(text(isQuestion ? 'closed' : 'kept'))
        case 'hide':
          return showMessage(text('hidden'))
        case 'show':
          return showMessage(text('shown'))
      }
    },
    onError: (problem) => {
      setIsConfirming(false)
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
      {!isHidden && (
        <Button disabled={decision.isPending} onClick={() => decide('keep')}>
          {text(isQuestion ? 'close' : 'keep')}
        </Button>
      )}

      {(kind === 'song' || kind === 'playlist') && (
        <>
          <Button
            look={isHidden ? 'primary' : 'danger'}
            disabled={decision.isPending}
            onClick={() => setIsConfirming(true)}
          >
            {text(action)}
          </Button>

          <ConfirmDialog
            title={text(`${action}Title`)}
            description={text(`${action}Description`)}
            action={text(action)}
            isDangerous={!isHidden}
            isWaiting={decision.isPending}
            isOpen={isConfirming}
            onOpenChange={setIsConfirming}
            onConfirm={() => decide(action)}
          />
        </>
      )}

      {isAdmin && person && (
        <ButtonLink
          href={writeAddress(`/people?${new URLSearchParams({ words: person.username })}`)}
        >
          {text('findPerson')}
        </ButtonLink>
      )}
    </FormActions>
  )
}
