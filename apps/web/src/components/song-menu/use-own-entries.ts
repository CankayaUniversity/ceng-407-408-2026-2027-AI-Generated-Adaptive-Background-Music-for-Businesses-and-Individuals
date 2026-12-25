import {
  ArrowDownTrayIcon,
  GlobeAltIcon,
  LockClosedIcon,
  PencilIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import type { MenuEntry } from '@/components/menu-entry'
import { useChangeSong } from '@/components/use-change-song'
import { useMessages } from '@/components/use-messages'
import { openWindow } from '@/components/windows/window-store'
import type { Song } from '@/lib/player/song'
import { findDownloadAddress } from '@/lib/player/songs-api'

export function useOwnEntries(song: Song, onDeleted: (() => void) | undefined): MenuEntry[] {
  const text = useTranslations('songMenu')
  const { showMessage } = useMessages()
  const { changeSong } = useChangeSong()

  const openTo = (visibility: 'private' | 'public') =>
    changeSong(song.id, { visibility }, () =>
      showMessage(text(visibility === 'public' ? 'isPublic' : 'isPrivate', { title: song.title })),
    )

  const makePublic: MenuEntry = {
    label: text('makePublic'),
    Icon: GlobeAltIcon,
    onSelect: () => openTo('public'),
  }

  const makePrivate: MenuEntry = {
    label: text('makePrivate'),
    Icon: LockClosedIcon,
    onSelect: () => openTo('private'),
  }

  if (!song.is_mine) {
    return []
  }

  return [
    {
      label: text('rename'),
      Icon: PencilIcon,
      onSelect: () => openWindow({ name: 'rename', song }),
    },
    ...(song.visibility === 'public' ? [] : [makePublic]),
    ...(song.visibility === 'private' ? [] : [makePrivate]),
    {
      label: text('download'),
      Icon: ArrowDownTrayIcon,
      file: findDownloadAddress(song.id),
    },
    {
      label: text('delete'),
      Icon: TrashIcon,
      isDangerous: true,
      onSelect: () => openWindow({ name: 'delete', song, onDeleted }),
    },
  ]
}
