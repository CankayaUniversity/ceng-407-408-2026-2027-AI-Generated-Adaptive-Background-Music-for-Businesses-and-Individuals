import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/button'

import { AuthCard } from './auth-card'
import { AuthForm } from './auth-form'
import { isEmail } from './check-fields'
import { EmailField } from './email-field'
import { FormProblem } from './form-problem'

type LinkRequestProps = {
  title: string
  description: string
  describeSent: (email: string) => string
  request: {
    mutate: (link: { body: { email: string } }) => void
    reset: () => void
    isPending: boolean
    isSuccess: boolean
    error: unknown
  }
  children: ReactNode
}

export function LinkRequest({
  title,
  description,
  describeSent,
  request,
  children,
}: LinkRequestProps) {
  const text = useTranslations('auth.link')
  const [email, setEmail] = useState('')
  const [isChecked, setIsChecked] = useState(false)
  const address = email.trim()

  if (request.isSuccess) {
    return (
      <div role="status">
        <AuthCard title={text('sentTitle')} description={describeSent(address)}>
          <p>{text('late')}</p>

          <Button isWide onClick={request.reset}>
            {text('otherAddress')}
          </Button>
        </AuthCard>
      </div>
    )
  }

  return (
    <AuthCard title={title} description={description}>
      <AuthForm
        isReady={isEmail(email)}
        onRefuse={() => setIsChecked(true)}
        onSend={() => request.mutate({ body: { email: address } })}
      >
        <EmailField value={email} isChecked={isChecked} onChange={setEmail} />

        {request.error !== null && <FormProblem problem={request.error} />}

        <Button type="submit" look="primary" isWide disabled={request.isPending}>
          {text('send')}
        </Button>
      </AuthForm>

      {children}
    </AuthCard>
  )
}
