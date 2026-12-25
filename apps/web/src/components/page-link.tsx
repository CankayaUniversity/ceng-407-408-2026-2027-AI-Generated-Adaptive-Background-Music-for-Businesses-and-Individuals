'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ComponentType, ReactNode, SVGProps } from 'react'

type PageIcon = ComponentType<SVGProps<SVGSVGElement>>

export type MenuPage = {
  href: Route
  Icon: PageIcon
  OpenIcon: PageIcon
}

export type MenuLink = {
  page: MenuPage
  label: string
  badge?: ReactNode
}

type PageLinkProps = MenuLink & {
  className: string | undefined
}

export function PageLink({ page, label, badge, className }: PageLinkProps) {
  const { href, Icon, OpenIcon } = page
  const isOpen = usePathname() === href
  const CurrentIcon = isOpen ? OpenIcon : Icon

  return (
    <Link className={className} href={href} aria-current={isOpen ? 'page' : undefined}>
      <CurrentIcon />

      <span>{label}</span>

      {badge}
    </Link>
  )
}
