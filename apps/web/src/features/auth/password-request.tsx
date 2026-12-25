'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { api } from '@/lib/api/browser'

import styles from './auth-form.module.css'
import { LinkRequest } from './link-request'

export function PasswordRequest() {
  const text = useTranslations()
  const request = api.useMutation('post', '/api/auth/password-links')

  return (
    <LinkRequest
      title={text('pages.forgotPassword')}
      description={text('auth.forgot.description')}
      describeSent={(email) => text('auth.link.resetSent', { email })}
      request={request}
    >
      <Link className={styles.link} href="/login">
        {text('pages.login')}
      </Link>
    </LinkRequest>
  )
}
