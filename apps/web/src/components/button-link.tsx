import type { Route } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { chooseButtonClass, type ButtonLook } from './button-class'

type ButtonLinkProps = {
  href: Route
  look?: ButtonLook
  children: ReactNode
}

export function ButtonLink({ href, look, children }: ButtonLinkProps) {
  return (
    <Link className={chooseButtonClass(look)} href={href}>
      {children}
    </Link>
  )
}
