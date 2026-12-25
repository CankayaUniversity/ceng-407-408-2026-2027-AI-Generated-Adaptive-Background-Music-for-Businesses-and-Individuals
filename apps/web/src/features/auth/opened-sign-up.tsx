import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { ErrorState } from '@/components/error-state'
import { api } from '@/lib/api/browser'
import { hasCode } from '@/lib/api/problem'

import { AuthCard } from './auth-card'
import { isOldLink } from './is-old-link'
import { LoadingCard } from './loading-card'
import { NewAccount } from './new-account'

type OpenedSignUpProps = {
  token: string
  inviteOnly: ReactNode
  oldLink: ReactNode
}

export function OpenedSignUp({ token, inviteOnly, oldLink }: OpenedSignUpProps) {
  const text = useTranslations('pages')

  const link = api.useQuery(
    'post',
    '/api/auth/sign-up-links/open',
    { body: { token } },
    { staleTime: Infinity },
  )

  if (link.data) {
    return <NewAccount email={link.data.email} token={token} oldLink={oldLink} />
  }

  if (isOldLink(link.error)) {
    return oldLink
  }

  if (hasCode(link.error, 'sign_up_closed')) {
    return inviteOnly
  }

  if (link.isError) {
    return (
      <AuthCard title={text('signUp')}>
        <ErrorState problem={link.error} onRetry={() => void link.refetch()} />
      </AuthCard>
    )
  }

  return <LoadingCard page="signUp" />
}
