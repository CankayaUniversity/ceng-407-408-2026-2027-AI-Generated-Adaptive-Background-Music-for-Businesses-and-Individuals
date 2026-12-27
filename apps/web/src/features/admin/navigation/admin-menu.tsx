'use client'

import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { SideMenu } from '@/components/side-menu'
import { homeAddress } from '@/lib/addresses'
import { useMe } from '@/lib/session/session-provider'

import { adminPages, findPagesOf } from './pages'
import { useAdminAddress } from './use-admin-address'

const appPage = { href: homeAddress, Icon: ArrowLeftIcon }

export function AdminMenu() {
  const text = useTranslations('admin')
  const writeAddress = useAdminAddress()

  const links = findPagesOf(useMe()?.role).map((name) => {
    const { place, Icon } = adminPages[name]

    return { page: { href: writeAddress(place), Icon }, label: text(`pages.${name}`) }
  })

  return (
    <SideMenu
      label={text('menu')}
      groups={[
        { links: [{ page: appPage, label: text('back') }] },
        { heading: text('name'), links },
      ]}
    />
  )
}
