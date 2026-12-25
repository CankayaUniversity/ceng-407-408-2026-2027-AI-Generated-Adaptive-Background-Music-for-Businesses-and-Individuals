import { EllipsisHorizontalIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { Menu } from '@/components/menu'
import type { Schema } from '@/lib/api/schema-type'
import { useMe } from '@/lib/session/session-provider'

import { RecordRow } from '../parts/record-row'
import { StateLabel } from '../parts/state-label'
import { useAdminFormats } from '../use-admin-formats'

import type { AccountWindow } from './account-windows'
import { useAccountEntries } from './use-account-entries'

type AccountRecordProps = {
  account: Schema<'Account'>
  onOpen: (name: AccountWindow['name']) => void
}

export function AccountRecord({ account, onOpen }: AccountRecordProps) {
  const text = useTranslations()
  const { writeDay } = useAdminFormats()
  const entries = useAccountEntries(account, onOpen)
  const isMine = useMe()?.id === account.id
  const label = text('admin.people.actions', { name: account.name })

  return (
    <RecordRow
      title={isMine ? `${account.name} (${text('admin.people.you')})` : account.name}
      state={
        account.block_reason !== null && (
          <StateLabel look="bad">{text('admin.people.blocked')}</StateLabel>
        )
      }
      details={[
        text(`admin.roles.${account.role}`),
        `@${account.username}`,
        account.email,
        text('shared.songCount', { count: account.song_count }),
        text('admin.people.joined', { day: writeDay(account.created_at) }),
      ]}
      actions={
        <Menu
          label={label}
          trigger={<IconButton label={label} Icon={EllipsisHorizontalIcon} />}
          entries={entries}
        />
      }
    >
      {account.block_reason !== null && (
        <p>{text('admin.people.blockedBecause', { reason: account.block_reason })}</p>
      )}
    </RecordRow>
  )
}
