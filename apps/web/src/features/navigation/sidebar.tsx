'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { SideMenu } from '@/components/side-menu'

import { menuPages } from './pages'

const pages = ['home', 'explore', 'create', 'mood'] as const

export function Sidebar({ children }: { children: ReactNode }) {
  const text = useTranslations()
  const links = pages.map((page) => ({ page: menuPages[page], label: text(`pages.${page}`) }))

  return (
    <SideMenu label={text('navigation.label')} groups={[{ links }]}>
      {children}
    </SideMenu>
  )
}
