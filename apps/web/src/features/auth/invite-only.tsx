import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'

import { AuthCard } from './auth-card'
import { Contact } from './contact'

export function InviteOnly({ contactEmail }: { contactEmail: string | null }) {
  const text = useTranslations()

  return (
    <AuthCard title={text('auth.signUp.closedTitle')} description={text('auth.signUp.closed')}>
      <Contact email={contactEmail} />

      <ButtonLink href="/login" look="primary">
        {text('pages.login')}
      </ButtonLink>
    </AuthCard>
  )
}
