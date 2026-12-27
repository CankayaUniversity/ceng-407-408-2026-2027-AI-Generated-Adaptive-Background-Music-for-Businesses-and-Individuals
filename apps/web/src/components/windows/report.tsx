import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { ChipGroup } from '@/components/chip-group'
import { DialogActions } from '@/components/dialog-actions'
import { TextArea } from '@/components/text-area'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { useReportReasonChoices } from '@/lib/choices'
import { longestReport } from '@/lib/limits'

import type { Thing } from './thing'
import { WindowForm } from './window-form'
import { closeWindow } from './window-store'

function findTarget(thing: Thing) {
  switch (thing.kind) {
    case 'song':
      return { kind: thing.kind, song_id: thing.song.id }
    case 'playlist':
      return { kind: thing.kind, playlist_id: thing.playlist.id }
    case 'person':
      return { kind: thing.kind, username: thing.person.username }
  }
}

export function Report({ thing }: { thing: Thing }) {
  const text = useTranslations('windows.report')
  const choices = useReportReasonChoices()
  const { showMessage, showProblem } = useMessages()
  const [reason, setReason] = useState<Schema<'ReportReason'> | null>(null)
  const [words, setWords] = useState('')
  const needsWords = reason === 'copyright'
  const canSend = reason !== null && (!needsWords || words.trim() !== '')

  const report = api.useMutation('post', '/api/reports', {
    onSuccess: () => showMessage(text('sent')),
    onError: showProblem,
  })

  const send = () => {
    if (canSend && !report.isPending) {
      report.mutate({ body: { ...findTarget(thing), reason, words } }, { onSuccess: closeWindow })
    }
  }

  return (
    <WindowForm onSend={send}>
      <ChipGroup
        label={text('reason')}
        type="radio"
        choices={choices}
        chosen={reason ? [reason] : []}
        onChange={setReason}
      />

      <TextArea
        label={text('words')}
        isOptional={!needsWords}
        hint={needsWords ? text('copyrightHint') : undefined}
        longest={longestReport}
        value={words}
        onChange={setWords}
      />

      <DialogActions>
        <Button type="submit" look="primary" disabled={!canSend || report.isPending}>
          {text('send')}
        </Button>
      </DialogActions>
    </WindowForm>
  )
}
