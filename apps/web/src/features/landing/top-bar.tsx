import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import { ButtonLink } from '@/components/button-link'
import { LogoLink } from '@/components/logo-link'
import { LogoMark } from '@/components/logo-mark'
import { homeAddress, loginAddress } from '@/lib/addresses'
import { readMe } from '@/lib/session/me'

import styles from './top-bar.module.css'

type TopBarProps = {
  children?: ReactNode
}

export async function TopBar({ children }: TopBarProps) {
  const text = await getTranslations()
  const me = await readMe()

  return (
    <header className={styles.bar}>
      <LogoLink />

      {children}

      <ButtonLink href={me ? homeAddress : loginAddress} look="primary">
        <LogoMark />

        {text(me ? 'landing.open' : 'pages.login')}
      </ButtonLink>
    </header>
  )
}
