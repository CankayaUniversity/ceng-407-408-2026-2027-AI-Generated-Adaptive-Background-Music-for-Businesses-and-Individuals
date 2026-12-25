'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { PasswordField } from '@/components/password-field'
import { longestPassword } from '@/lib/limits'
import { api } from '@/lib/api/browser'
import { hasCode } from '@/lib/api/problem'
import { saveLanguage } from '@/locales/change-language'

import { AuthForm } from './auth-form'
import styles from './auth-form.module.css'
import { BlockedNotice } from './blocked-notice'
import { isEmail } from './check-fields'
import { EmailField } from './email-field'
import { FormProblem } from './form-problem'
import { OtherPage } from './other-page'

type LoginFormProps = {
  returnAddress: Route
  blockedMessage: string | null
  contactEmail: string | null
}

export function LoginForm({ returnAddress, blockedMessage, contactEmail }: LoginFormProps) {
  const text = useTranslations()
  const openLanguage = useLocale()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isChecked, setIsChecked] = useState(false)

  const login = api.useMutation('post', '/api/auth/login', {
    onSuccess: async ({ language }) => {
      if (language !== openLanguage) {
        await saveLanguage(language)
      }

      window.location.replace(returnAddress)
    },
  })

  const problem: unknown = login.error
  const message = hasCode(problem, 'blocked') ? problem.message : blockedMessage

  return (
    <AuthForm
      isReady={isEmail(email) && password !== ''}
      onRefuse={() => setIsChecked(true)}
      onSend={() => login.mutate({ body: { email: email.trim(), password } })}
    >
      {message && <BlockedNotice message={message} contactEmail={contactEmail} />}

      <EmailField value={email} isChecked={isChecked} onChange={setEmail} />

      <PasswordField
        label={text('shared.password')}
        autoComplete="current-password"
        maxLength={longestPassword}
        value={password}
        problem={isChecked && password === '' ? text('auth.problems.password') : undefined}
        onChange={setPassword}
      />

      {login.isError && !hasCode(problem, 'blocked') && <FormProblem problem={problem} />}

      <Button type="submit" look="primary" isWide disabled={login.isPending || login.isSuccess}>
        {text('pages.login')}
      </Button>

      <div className={styles.loginLinks}>
        <Link className={styles.link} href="/forgot-password">
          {text('pages.forgotPassword')}
        </Link>

        <OtherPage
          question={text('auth.login.newHere')}
          href="/sign-up"
          label={text('auth.login.signUp')}
        />
      </div>
    </AuthForm>
  )
}
