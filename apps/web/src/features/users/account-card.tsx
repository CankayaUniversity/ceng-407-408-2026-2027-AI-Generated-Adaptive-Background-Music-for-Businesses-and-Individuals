'use client'

import { ChevronRightIcon } from '@heroicons/react/24/outline'
import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { LanguageChoice } from '@/components/language-choice'
import { ThemeChoice } from '@/components/theme/theme-choice'

import styles from './account-card.module.css'

export function AccountCard({ email }: { email: string }) {
  const text = useTranslations()

  return (
    <Card title={text('settings.account.title')} description={email}>
      <div className={styles.parts}>
        <Link className={styles.entry} href="/settings/profile">
          <span>
            <span className={styles.name}>{text('pages.editProfile')}</span>

            <span className={styles.description}>{text('settings.account.editDescription')}</span>
          </span>

          <ChevronRightIcon aria-hidden="true" />
        </Link>

        <ThemeChoice />

        <LanguageChoice />
      </div>
    </Card>
  )
}
