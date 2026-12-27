import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { signUpAddress } from '@/lib/addresses'
import { complaintAddress } from '@/lib/legal-links'

import styles from './library-invitation.module.css'

export function LibraryInvitation() {
  const text = useTranslations()

  return (
    <div className={styles.invitation}>
      <strong>{text('library.guest.title')}</strong>

      <p>{text('library.guest.description')}</p>

      <ButtonLink href={signUpAddress}>{text('pages.signUp')}</ButtonLink>

      <ButtonLink look="quiet" href={complaintAddress}>
        {text('legal.complaint')}
      </ButtonLink>
    </div>
  )
}
