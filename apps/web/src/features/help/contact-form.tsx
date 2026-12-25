'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { Card } from '@/components/card'
import { TextArea } from '@/components/text-area'
import { useMessages } from '@/components/use-messages'
import { WindowForm } from '@/components/windows/window-form'
import { writeLoginAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'
import { longestReport } from '@/lib/limits'
import { useMe } from '@/lib/session/session-provider'

export function ContactForm() {
  const text = useTranslations()
  const isVisitor = useMe() === null
  const { showMessage, showProblem } = useMessages()
  const [words, setWords] = useState('')

  const message = api.useMutation('post', '/api/reports', {
    onSuccess: () => {
      setWords('')
      showMessage(text('help.contact.sent'))
    },
    onError: showProblem,
  })

  if (isVisitor) {
    return (
      <Card title={text('help.contact.title')} description={text('help.contact.visitor')}>
        <div>
          <ButtonLink look="primary" href={writeLoginAddress('/help')}>
            {text('pages.login')}
          </ButtonLink>
        </div>
      </Card>
    )
  }

  const send = () => message.mutate({ body: { kind: 'question', reason: 'other', words } })

  return (
    <Card title={text('help.contact.title')} description={text('help.contact.description')}>
      <WindowForm onSend={send}>
        <TextArea
          label={text('help.contact.words')}
          example={text('help.contact.example')}
          longest={longestReport}
          value={words}
          onChange={setWords}
        />

        <div>
          <Button type="submit" look="primary" disabled={words.trim() === '' || message.isPending}>
            {text('help.contact.send')}
          </Button>
        </div>
      </WindowForm>
    </Card>
  )
}
