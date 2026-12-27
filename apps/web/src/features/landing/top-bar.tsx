import { getTranslations } from 'next-intl/server'

import { ButtonLink } from '@/components/button-link'
import { LanguageSwitch } from '@/components/language-switch'
import { LogoLink } from '@/components/logo-link'
import { ThemeButton } from '@/components/theme/theme-button'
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

      <div className={styles.tools}>
        <LanguageSwitch />

        <ThemeButton />

        <ButtonLink href={me ? homeAddress : loginAddress} look="primary">
          {text(me ? 'landing.open' : 'pages.login')}
        </ButtonLink>
      </div>
    </header>
  )
}
