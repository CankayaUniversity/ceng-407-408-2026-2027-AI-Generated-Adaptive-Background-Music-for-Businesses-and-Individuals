import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { ButtonLink } from '@/components/button-link'

import { AuthCard } from './auth-card'
import styles from './old-link.module.css'

export function OldLink({ children }: { children: ReactNode }) {
  const text = useTranslations()

  return (
    <AuthCard title={text('auth.link.oldTitle')} description={text('auth.link.old')}>
      <div className={styles.actions}>
        {children}

        <ButtonLink href="/login">{text('pages.login')}</ButtonLink>
      </div>
    </AuthCard>
  )
}
