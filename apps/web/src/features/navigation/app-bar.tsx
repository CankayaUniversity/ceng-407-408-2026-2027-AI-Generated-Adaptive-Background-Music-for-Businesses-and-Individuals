'use client'

import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { ButtonLink } from '@/components/button-link'
import { LanguageSwitch } from '@/components/language-switch'
import { ThemeButton } from '@/components/theme/theme-button'
import { TopBar } from '@/components/top-bar'
import { signUpAddress, writeLoginAddress } from '@/lib/addresses'
import { useMe } from '@/lib/session/session-provider'

import styles from './app-bar.module.css'
import { PersonMenu } from './person-menu'

type AppBarProps = {
  title?: ReactNode
  search?: ReactNode
  news?: ReactNode
}

export function AppBar({ title, search, news }: AppBarProps) {
  const text = useTranslations('pages')
  const pathname = usePathname()
  const me = useMe()

  return (
    <TopBar title={title}>
      {search}

      <span className={styles.theme}>
        <ThemeButton />
      </span>

      {me ? (
        <>
          {news}

          <PersonMenu me={me} />
        </>
      ) : (
        <>
          <LanguageSwitch />

          <span className={styles.signUp}>
            <ButtonLink href={signUpAddress}>{text('signUp')}</ButtonLink>
          </span>

          <ButtonLink look="primary" href={writeLoginAddress(pathname)}>
            {text('login')}
          </ButtonLink>
        </>
      )}
    </TopBar>
  )
}
