import { useLocale, useTranslations } from 'next-intl'

import { Avatar } from '@/components/avatar'
import { findInitials } from '@/components/initials'
import { PopoverPanel } from '@/components/popover-panel'
import type { Schema } from '@/lib/api/schema-type'

import styles from './person-menu.module.css'
import { PersonPanel } from './person-panel'

export function PersonMenu({ me }: { me: Schema<'Me'> }) {
  const text = useTranslations('navigation')
  const language = useLocale()
  const name = me.picture ? me.name : `${findInitials(me.name, language)}, ${me.name}`

  return (
    <PopoverPanel
      title={text('account')}
      trigger={
        <button type="button" className={styles.trigger} aria-label={`${text('account')}, ${name}`}>
          <Avatar name={me.name} picture={me.picture} />
        </button>
      }
    >
      {(close) => <PersonPanel me={me} onClose={close} />}
    </PopoverPanel>
  )
}
