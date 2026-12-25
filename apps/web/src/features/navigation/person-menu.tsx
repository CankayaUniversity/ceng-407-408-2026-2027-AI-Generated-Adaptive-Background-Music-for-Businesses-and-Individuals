import {
  ArrowLeftStartOnRectangleIcon,
  Cog6ToothIcon,
  ShieldCheckIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline'
import { useMutation } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'

import { Avatar } from '@/components/avatar'
import { Menu } from '@/components/menu'
import type { MenuEntry } from '@/components/menu-entry'
import { useMessages } from '@/components/use-messages'
import { adminAddress, writePersonAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'
import { logOut } from '@/lib/session/log-out'

import styles from './person-menu.module.css'

export function PersonMenu({ me }: { me: Schema<'Me'> }) {
  const text = useTranslations()
  const { showProblem } = useMessages()
  const leave = useMutation({ mutationFn: logOut, onError: showProblem })

  const adminEntries: MenuEntry[] =
    me.role === 'user'
      ? []
      : [{ label: text('navigation.admin'), Icon: ShieldCheckIcon, href: adminAddress }]

  return (
    <Menu
      label={text('navigation.account')}
      trigger={
        <button type="button" className={styles.trigger}>
          <Avatar name={me.name} picture={me.picture} />

          <span className={styles.texts}>
            <span className={styles.name}>{me.name}</span>

            <span className={styles.username}>{`@${me.username}`}</span>
          </span>
        </button>
      }
      entries={[
        {
          label: text('pages.profile'),
          Icon: UserCircleIcon,
          href: writePersonAddress(me.username),
        },
        { label: text('pages.settings'), Icon: Cog6ToothIcon, href: '/settings' },
        ...adminEntries,
        {
          label: text('navigation.logOut'),
          Icon: ArrowLeftStartOnRectangleIcon,
          isDisabled: leave.isPending,
          onSelect: () => leave.mutate(),
        },
      ]}
    />
  )
}
