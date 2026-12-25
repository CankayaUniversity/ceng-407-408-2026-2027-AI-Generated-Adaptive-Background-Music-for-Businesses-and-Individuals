import { useTranslations } from 'next-intl'

import { api } from '@/lib/api/browser'

import { LinkRequest } from './link-request'
import { OtherPage } from './other-page'

export function SignUpRequest() {
  const text = useTranslations()
  const request = api.useMutation('post', '/api/auth/sign-up-links')

  return (
    <LinkRequest
      title={text('pages.signUp')}
      description={text('auth.signUp.description')}
      describeSent={(email) => text('auth.link.signUpSent', { email })}
      request={request}
    >
      <OtherPage question={text('auth.signUp.known')} href="/login" label={text('pages.login')} />
    </LinkRequest>
  )
}
