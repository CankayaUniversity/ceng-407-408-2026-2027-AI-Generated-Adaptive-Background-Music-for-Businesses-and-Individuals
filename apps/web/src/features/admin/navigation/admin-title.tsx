'use client'

import { ArrowLeftIcon, ChevronUpDownIcon } from '@heroicons/react/24/outline'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Menu } from '@/components/menu'
import { homeAddress } from '@/lib/addresses'
import { useMe } from '@/lib/session/session-provider'
import { useIsPhone } from '@/lib/use-is-phone'

import { adminPages, findPagesOf } from './pages'
import { useAdminAddress } from './use-admin-address'

export function AdminTitle() {
  const text = useTranslations('admin')
  const pathname = usePathname()
  const isPhone = useIsPhone()
  const writeAddress = useAdminAddress()
  const pages = findPagesOf(useMe()?.role)
  const openPage = pages.find((name) => writeAddress(adminPages[name].place) === pathname)

  if (!isPhone) {
    return text('name')
  }

  return (
    <Menu
      label={text('menu')}
      trigger={
        <Button look="quiet">
          {text(openPage ? `pages.${openPage}` : 'name')}

          <ChevronUpDownIcon aria-hidden="true" />
        </Button>
      }
      entries={[
        { label: text('back'), Icon: ArrowLeftIcon, href: homeAddress },
        ...pages.map((name) => ({
          label: text(`pages.${name}`),
          Icon: adminPages[name].Icon,
          href: writeAddress(adminPages[name].place),
        })),
      ]}
    />
  )
}
