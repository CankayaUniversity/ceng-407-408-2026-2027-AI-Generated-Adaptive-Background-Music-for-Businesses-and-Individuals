import {
  LockClosedIcon,
  LockOpenIcon,
  TrashIcon,
  UserCircleIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import type { MenuEntry } from '@/components/menu-entry'
import { useMessages } from '@/components/use-messages'
import { writePersonAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { useMe } from '@/lib/session/session-provider'

import type { AccountWindow } from './account-windows'

export function useAccountEntries(
  { id, name, username, block_reason: blockReason }: Schema<'Account'>,
  onOpen: (name: AccountWindow['name']) => void,
): MenuEntry[] {
  const text = useTranslations('admin.people')
  const shared = useTranslations('shared')
  const isMine = useMe()?.id === id
  const { showMessage, showProblem } = useMessages()

  const unblocking = api.useMutation('delete', '/api/admin/accounts/{account_id}/block', {
    onSuccess: () => showMessage(text('wasUnblocked', { name })),
    onError: showProblem,
  })

  const profile = {
    label: text('openProfile'),
    Icon: UserCircleIcon,
    href: writePersonAddress(username),
  }

  if (isMine) {
    return [profile]
  }

  return [
    profile,
    { label: text('changeRole'), Icon: UserGroupIcon, onSelect: () => onOpen('role') },
    blockReason === null
      ? { label: text('block'), Icon: LockClosedIcon, onSelect: () => onOpen('block') }
      : {
          label: text('unblock'),
          Icon: LockOpenIcon,
          isDisabled: unblocking.isPending,
          onSelect: () => unblocking.mutate({ params: { path: { account_id: id } } }),
        },
    {
      label: shared('deleteAccount'),
      Icon: TrashIcon,
      isDangerous: true,
      onSelect: () => onOpen('delete'),
    },
  ]
}
