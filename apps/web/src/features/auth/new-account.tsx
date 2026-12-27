import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/button'
import { TextField } from '@/components/text-field'
import { longestName } from '@/lib/limits'
import { onboardingAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'

import { AuthCard } from './auth-card'
import { AuthForm } from './auth-form'
import { isLongEnough } from './check-fields'
import { Consent } from './consent'
import { FormProblem } from './form-problem'
import { isOldLink } from './is-old-link'
import { NewPasswordField } from './new-password-field'
import { TermsConsent } from './terms-consent'

type NewAccountProps = {
  email: string
  token: string
  oldLink: ReactNode
}

export function NewAccount({ email, token, oldLink }: NewAccountProps) {
  const text = useTranslations()
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [isAdult, setIsAdult] = useState(false)
  const [acceptsTerms, setAcceptsTerms] = useState(false)
  const [isChecked, setIsChecked] = useState(false)
  const wantedName = name.trim()

  const signUp = api.useMutation('post', '/api/auth/sign-up', {
    onSuccess: () => window.location.replace(onboardingAddress),
  })

  function send() {
    signUp.mutate({
      body: { token, name: wantedName, password, is_adult: true, accepted_terms: '2026-12-25' },
    })
  }

  if (isOldLink(signUp.error)) {
    return oldLink
  }

  return (
    <AuthCard title={text('pages.signUp')} description={text('auth.signUp.details')}>
      <AuthForm
        isReady={wantedName !== '' && isLongEnough(password) && isAdult && acceptsTerms}
        onRefuse={() => setIsChecked(true)}
        onSend={send}
      >
        <TextField
          label={text('shared.email')}
          type="email"
          autoComplete="username"
          readOnly
          value={email}
          onChange={() => undefined}
        />

        <TextField
          label={text('auth.signUp.name')}
          autoComplete="name"
          maxLength={longestName}
          value={name}
          problem={isChecked && wantedName === '' ? text('shared.nameMissing') : undefined}
          onChange={setName}
        />

        <NewPasswordField
          label={text('shared.password')}
          value={password}
          isChecked={isChecked}
          onChange={setPassword}
        />

        <Consent
          isGiven={isAdult}
          problem={isChecked && !isAdult ? text('auth.problems.adult') : undefined}
          onChange={setIsAdult}
        >
          {text('auth.signUp.adult')}
        </Consent>

        <TermsConsent
          isGiven={acceptsTerms}
          problem={isChecked && !acceptsTerms ? text('auth.problems.terms') : undefined}
          onChange={setAcceptsTerms}
        />

        {signUp.isError && <FormProblem problem={signUp.error} />}

        <Button type="submit" look="primary" isWide disabled={signUp.isPending || signUp.isSuccess}>
          {text('pages.signUp')}
        </Button>
      </AuthForm>
    </AuthCard>
  )
}
