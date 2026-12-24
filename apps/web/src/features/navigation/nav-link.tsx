'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { menuPages, type MenuPageName } from './pages'

type NavLinkProps = {
  page: MenuPageName
  label: string
  className: string | undefined
}

export function NavLink({ page, label, className }: NavLinkProps) {
  const { href, Icon, OpenIcon } = menuPages[page]
  const isOpen = usePathname() === href
  const CurrentIcon = isOpen ? OpenIcon : Icon

  return (
    <Link className={className} href={href} aria-current={isOpen ? 'page' : undefined}>
      <CurrentIcon />

      <span>{label}</span>
    </Link>
  )
}
