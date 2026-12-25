import { getTranslations } from 'next-intl/server'

import { ButtonLink } from '@/components/button-link'
import { LogoLink } from '@/components/logo-link'
import { LogoMark } from '@/components/logo-mark'
import { homeAddress, loginAddress } from '@/lib/addresses'
import { readMe } from '@/lib/session/me'

import { SectionLinks } from './section-links'
import styles from './top-bar.module.css'

export async function TopBar() {
  const text = await getTranslations()
  const me = await readMe()

  return (
    <header className={styles.bar}>
      <LogoLink />

      {!me && <SectionLinks />}

      <ButtonLink href={me ? homeAddress : loginAddress} look="primary">
        <LogoMark />

        {text(me ? 'landing.open' : 'pages.login')}
      </ButtonLink>
    </header>
  )
}
