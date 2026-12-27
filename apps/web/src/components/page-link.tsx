'use client'

import { motion } from 'motion/react'
import type { Route } from 'next'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ComponentType, ReactNode, SVGProps } from 'react'

import { glide } from '@/lib/motion'

import styles from './page-link.module.css'

export type MenuPage = {
  href: Route
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}

export type MenuLink = {
  page: MenuPage
  label: string
  badge?: ReactNode
}

type PageLinkProps = MenuLink & {
  className: string | undefined
  marker?: string
}

export function PageLink({ page, label, badge, className, marker }: PageLinkProps) {
  const { href, Icon } = page
  const isOpen = usePathname() === href

  return (
    <Link className={className} href={href} aria-current={isOpen ? 'page' : undefined}>
      {isOpen && marker && (
        <motion.i
          className={styles.marker}
          layoutId={marker}
          layoutDependency={href}
          transition={glide}
          aria-hidden="true"
        />
      )}

      <Icon aria-hidden="true" />

      <span>{label}</span>

      {badge}
    </Link>
  )
}
