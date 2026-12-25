import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Consent } from './consent'

type TermsConsentProps = {
  isGiven: boolean
  onChange: (isGiven: boolean) => void
  problem: string | undefined
}

export function TermsConsent(consent: TermsConsentProps) {
  const text = useTranslations('auth.signUp')

  return (
    <Consent {...consent}>
      {text.rich('terms', {
        terms: (words) => (
          <Link href="/terms" target="_blank">
            {words}
          </Link>
        ),
        privacy: (words) => (
          <Link href="/privacy" target="_blank">
            {words}
          </Link>
        ),
      })}
    </Consent>
  )
}
