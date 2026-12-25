import type { ReactNode } from 'react'

import { PageLink } from '@/components/page-link'

import { menuPages, type MenuPageName } from './pages'

type NavLinkProps = {
  page: MenuPageName
  label: string
  className: string | undefined
  badge?: ReactNode
}

export function NavLink({ page, ...link }: NavLinkProps) {
  return <PageLink page={menuPages[page]} {...link} />
}
