'use client'

import { ChevronUpIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Menu } from '@/components/menu'
import type { MenuEntry } from '@/components/menu-entry'

import styles from './footer.module.css'

export function LegalMenu({ entries }: { entries: MenuEntry[] }) {
  const text = useTranslations('landing.footer')

  return (
    <Menu
      label={text('menu')}
      trigger={
        <button type="button" className={styles.trigger}>
          {text('short')}

          <ChevronUpIcon aria-hidden="true" />
        </button>
      }
      entries={entries}
    />
  )
}
