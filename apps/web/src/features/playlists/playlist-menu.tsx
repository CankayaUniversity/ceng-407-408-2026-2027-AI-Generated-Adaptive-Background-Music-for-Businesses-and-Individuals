import {
  DocumentDuplicateIcon,
  EllipsisHorizontalIcon,
  FlagIcon,
  GlobeAltIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { Menu } from '@/components/menu'
import type { MenuEntry } from '@/components/menu-entry'
import { openWindow } from '@/components/windows/window-store'
import type { Schema } from '@/lib/api/schema-type'

import { useCopyPlaylist } from './use-copy-playlist'
import { useDeletePlaylist } from './use-delete-playlist'

export function PlaylistMenu({ playlist }: { playlist: Schema<'PlaylistDetails'> }) {
  const text = useTranslations()
  const copy = useCopyPlaylist(playlist)
  const deletion = useDeletePlaylist(playlist)

  const copyEntry: MenuEntry = {
    label: text('playlist.copy'),
    Icon: DocumentDuplicateIcon,
    isDisabled: copy.isWaiting,
    onSelect: copy.copyPlaylist,
  }

  const ownEntries: MenuEntry[] = [
    {
      label: text('windows.share.audience'),
      Icon: GlobeAltIcon,
      onSelect: () => openWindow({ name: 'audience', thing: { kind: 'playlist', playlist } }),
    },
    copyEntry,
    {
      label: text('playlist.delete'),
      Icon: TrashIcon,
      isDangerous: true,
      isDisabled: deletion.isWaiting,
      onSelect: deletion.deletePlaylist,
    },
  ]

  const otherEntries: MenuEntry[] = [
    copyEntry,
    {
      label: text('songMenu.report'),
      Icon: FlagIcon,
      onSelect: () => openWindow({ name: 'report', thing: { kind: 'playlist', playlist } }),
    },
  ]

  return (
    <Menu
      label={playlist.title}
      trigger={<IconButton label={text('songMenu.label')} Icon={EllipsisHorizontalIcon} />}
      entries={playlist.is_mine ? ownEntries : otherEntries}
    />
  )
}
