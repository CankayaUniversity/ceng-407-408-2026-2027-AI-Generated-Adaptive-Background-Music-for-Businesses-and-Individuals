'use client'

import { ArrowLeftIcon, ChevronUpDownIcon } from '@heroicons/react/24/outline'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { Menu } from '@/components/menu'
import { PhoneHeader } from '@/components/phone-header'
import { homeAddress } from '@/lib/addresses'
import { useMe } from '@/lib/session/session-provider'

import styles from './admin-phone-bar.module.css'
import { adminPages, findPagesOf } from './pages'

export function AdminPhoneBar() {
  const text = useTranslations('admin')
  const pathname = usePathname()
  const pages = findPagesOf(useMe()?.role)
  const openPage = pages.find((page) => adminPages[page].href === pathname)

  return (
    <PhoneHeader>
      <div className={styles.back}>
        <ButtonLink href={homeAddress} look="quiet">
          <ArrowLeftIcon aria-hidden="true" />

          {text('back')}
        </ButtonLink>
      </div>

      <Menu
        label={text('menu')}
        trigger={
          <Button look="quiet">
            {text(openPage ? `pages.${openPage}` : 'name')}

            <ChevronUpDownIcon aria-hidden="true" />
          </Button>
        }
        entries={pages.map((page) => ({
          label: text(`pages.${page}`),
          Icon: adminPages[page].Icon,
          href: adminPages[page].href,
        }))}
      />
    </PhoneHeader>
  )
}
