'use client'

import { useTranslations } from 'next-intl'

import { SideMenu } from '@/components/side-menu'
import { useMe } from '@/lib/session/session-provider'
import { useUnreadCount } from '@/lib/use-unread-count'

import { menuPages, type MenuPageName } from './pages'
import { PersonMenu } from './person-menu'
import { UnreadBadge } from './unread-badge'
import { useLoginLink } from './use-login-link'

const listenPages = ['home', 'search', 'explore', 'library', 'history', 'notifications'] as const

const createPages = ['create', 'mood'] as const

export function Sidebar() {
  const text = useTranslations()
  const me = useMe()
  const unread = useUnreadCount()
  const loginLink = useLoginLink()

  const writeLinks = (pages: readonly MenuPageName[]) =>
    pages.map((page) => ({
      page: menuPages[page],
      label: text(`pages.${page}`),
      badge: page === 'notifications' && <UnreadBadge count={unread} />,
    }))

  return (
    <SideMenu
      label={text('navigation.label')}
      groups={[
        { links: writeLinks(listenPages) },
        { heading: text('navigation.createHeading'), links: writeLinks(createPages) },
      ]}
      lastLinks={[...writeLinks(['help']), ...(me ? [] : [loginLink])]}
    >
      {me && <PersonMenu me={me} />}
    </SideMenu>
  )
}
