'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { api } from '@/lib/api/browser'

import { AuthCard } from './auth-card'
import { AuthForm } from './auth-form'
import { isLongEnough } from './check-fields'
import { FormProblem } from './form-problem'
import { isOldLink } from './is-old-link'
import { LoadingCard } from './loading-card'
import { NewPasswordField } from './new-password-field'
import { OldLink } from './old-link'
import { useLinkToken } from './use-link-token'

export function ResetPassword() {
  const text = useTranslations()
  const link = useLinkToken()
  const [password, setPassword] = useState('')
  const [isChecked, setIsChecked] = useState(false)
  const reset = api.useMutation('post', '/api/auth/password')

  if (link.name === 'reading') {
    return <LoadingCard page="resetPassword" />
  }

  if (link.name === 'missing' || isOldLink(reset.error)) {
    return (
      <OldLink>
        <ButtonLink href="/forgot-password" look="primary">
          {text('auth.link.again')}
        </ButtonLink>
      </OldLink>
    )
  }

  if (reset.isSuccess) {
    return (
      <div role="status">
        <AuthCard title={text('auth.reset.doneTitle')} description={text('auth.reset.done')}>
          <ButtonLink href="/login" look="primary">
            {text('pages.login')}
          </ButtonLink>
        </AuthCard>
      </div>
    )
  }

  return (
    <AuthCard title={text('pages.resetPassword')} description={text('auth.reset.description')}>
      <AuthForm
        isReady={isLongEnough(password)}
        onRefuse={() => setIsChecked(true)}
        onSend={() => reset.mutate({ body: { token: link.token, password } })}
      >
        <NewPasswordField
          label={text('shared.newPassword')}
          value={password}
          isChecked={isChecked}
          onChange={setPassword}
        />

        {reset.isError && <FormProblem problem={reset.error} />}

        <Button type="submit" look="primary" isWide disabled={reset.isPending}>
          {text('auth.reset.save')}
        </Button>
      </AuthForm>
    </AuthCard>
  )
}
