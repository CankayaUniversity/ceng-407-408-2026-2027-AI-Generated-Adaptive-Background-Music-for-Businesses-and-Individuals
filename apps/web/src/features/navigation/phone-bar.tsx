'use client'

import { useTranslations } from 'next-intl'

import { LogoLink } from '@/components/logo-link'
import { PageLink } from '@/components/page-link'
import { PhoneHeader } from '@/components/phone-header'
import { useMe } from '@/lib/session/session-provider'
import { useUnreadCount } from '@/lib/use-unread-count'

import { NavLink } from './nav-link'
import { PersonMenu } from './person-menu'
import styles from './phone-bar.module.css'
import { UnreadBadge } from './unread-badge'
import { useLoginLink } from './use-login-link'

export function PhoneBar() {
  const text = useTranslations('pages')
  const me = useMe()
  const unread = useUnreadCount()
  const loginLink = useLoginLink()

  return (
    <PhoneHeader>
      <LogoLink />

      <div className={styles.links}>
        <NavLink page="help" label={text('help')} className={styles.link} />

        <NavLink
          page="notifications"
          label={text('notifications')}
          className={styles.link}
          badge={<UnreadBadge count={unread} />}
        />

        {me ? <PersonMenu me={me} /> : <PageLink {...loginLink} className={styles.link} />}
      </div>
    </PhoneHeader>
  )
}
