'use client'

import { useState } from 'react'

import { Button } from '@/components/button'
import { useTranslations } from 'next-intl'

import { InviteOnly } from './invite-only'
import { LoadingCard } from './loading-card'
import { OldLink } from './old-link'
import { OpenedSignUp } from './opened-sign-up'
import { SignUpRequest } from './sign-up-request'
import { useLinkToken } from './use-link-token'

type SignUpProps = {
  isOpen: boolean
  contactEmail: string | null
}

export function SignUp({ isOpen, contactEmail }: SignUpProps) {
  const text = useTranslations('auth.link')
  const link = useLinkToken()
  const [wantsNewLink, setWantsNewLink] = useState(false)

  if (link.name === 'reading') {
    return <LoadingCard page="signUp" />
  }

  if (link.name === 'missing' || wantsNewLink) {
    return isOpen ? <SignUpRequest /> : <InviteOnly contactEmail={contactEmail} />
  }

  return (
    <OpenedSignUp
      token={link.token}
      inviteOnly={<InviteOnly contactEmail={contactEmail} />}
      oldLink={
        <OldLink>
          <Button look="primary" onClick={() => setWantsNewLink(true)}>
            {text('again')}
          </Button>
        </OldLink>
      }
    />
  )
}
