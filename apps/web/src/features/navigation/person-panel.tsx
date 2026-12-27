import { useMutation } from '@tanstack/react-query'
import type { Route } from 'next'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { ComponentType, SVGProps } from 'react'

import { Avatar } from '@/components/avatar'
import { LanguageChoice } from '@/components/language-choice'
import { MovingLogout, MovingShield } from '@/components/moving-icon/action-icons'
import { ThemeChoice } from '@/components/theme/theme-choice'
import { useMessages } from '@/components/use-messages'
import { writeAdminAddress, writePersonAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'
import { logOut } from '@/lib/session/log-out'

import { menuPages } from './pages'
import styles from './person-panel.module.css'

type PersonPanelProps = {
  me: Schema<'Me'>
  onClose: () => void
}

type PanelLink = {
  href: Route
  label: string
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}

const pages = ['history', 'settings', 'help'] as const

export function PersonPanel({ me, onClose }: PersonPanelProps) {
  const text = useTranslations()
  const { showProblem } = useMessages()
  const leave = useMutation({ mutationFn: logOut, onError: showProblem })

  const links: PanelLink[] = pages.map((page) => ({
    ...menuPages[page],
    label: text(`pages.${page}`),
  }))

  if (me.admin_door) {
    links.push({
      href: writeAdminAddress(me.admin_door, ''),
      label: text('navigation.admin'),
      Icon: MovingShield,
    })
  }

  return (
    <div className={styles.panel}>
      <Link className={styles.person} href={writePersonAddress(me.username)} onClick={onClose}>
        <Avatar name={me.name} picture={me.picture} />

        <span className={styles.names}>
          <strong>{me.name}</strong>

          <span>{`@${me.username}`}</span>
        </span>
      </Link>

      <ul className={styles.links}>
        {links.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link className={styles.link} href={href} onClick={onClose}>
              <Icon />

              {label}
            </Link>
          </li>
        ))}
      </ul>

      <div className={styles.choices}>
        <ThemeChoice />

        <LanguageChoice />
      </div>

      <button
        type="button"
        className={styles.link}
        disabled={leave.isPending}
        onClick={() => leave.mutate()}
      >
        <MovingLogout />

        {text('navigation.logOut')}
      </button>
    </div>
  )
}
