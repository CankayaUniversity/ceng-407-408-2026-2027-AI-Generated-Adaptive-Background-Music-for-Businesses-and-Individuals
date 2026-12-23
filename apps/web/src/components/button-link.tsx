import type { Route } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'

import styles from './button.module.css'

type ButtonLinkProps = {
  href: Route
  look?: 'primary'
  children: ReactNode
}

export function ButtonLink({ href, look, children }: ButtonLinkProps) {
  return (
    <Link className={[styles.button, look && styles[look]].join(' ')} href={href}>
      {children}
    </Link>
  )
}
