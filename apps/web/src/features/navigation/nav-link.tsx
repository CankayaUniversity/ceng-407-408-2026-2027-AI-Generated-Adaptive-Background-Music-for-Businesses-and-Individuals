'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import type { NavigationPage } from './pages'

type NavLinkProps = {
  page: NavigationPage
  label: string
  className: string | undefined
}

export function NavLink({ page, label, className }: NavLinkProps) {
  const isOpen = usePathname() === page.href
  const Icon = isOpen ? page.OpenIcon : page.Icon

  return (
    <Link className={className} href={page.href} aria-current={isOpen ? 'page' : undefined}>
      <Icon aria-hidden="true" />

      <span>{label}</span>
    </Link>
  )
}
