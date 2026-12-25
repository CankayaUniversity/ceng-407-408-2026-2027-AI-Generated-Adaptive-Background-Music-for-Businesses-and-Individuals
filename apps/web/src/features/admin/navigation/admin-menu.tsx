'use client'

import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { SideMenu } from '@/components/side-menu'
import { homeAddress } from '@/lib/addresses'
import { useMe } from '@/lib/session/session-provider'

import { adminPages, findPagesOf } from './pages'

const appPage = { href: homeAddress, Icon: ArrowLeftIcon, OpenIcon: ArrowLeftIcon }

export function AdminMenu() {
  const text = useTranslations('admin')
  const pages = findPagesOf(useMe()?.role)

  return (
    <SideMenu
      label={text('menu')}
      groups={[
        { links: [{ page: appPage, label: text('back') }] },
        {
          heading: text('name'),
          links: pages.map((page) => ({ page: adminPages[page], label: text(`pages.${page}`) })),
        },
      ]}
    />
  )
}
