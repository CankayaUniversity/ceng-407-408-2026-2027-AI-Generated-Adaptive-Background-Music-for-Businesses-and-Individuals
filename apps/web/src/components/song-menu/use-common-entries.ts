import {
  FlagIcon,
  ForwardIcon,
  MusicalNoteIcon,
  PlusIcon,
  QueueListIcon,
  ShareIcon,
  UserIcon,
} from '@heroicons/react/24/outline'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'

import type { MenuEntry } from '@/components/menu-entry'
import { useQueueSong } from '@/components/use-queue-song'
import { openWindow } from '@/components/windows/window-store'
import { writeLoginAddress, writePersonAddress, writeSongAddress } from '@/lib/addresses'
import type { Song } from '@/lib/player/song'
import { useMe } from '@/lib/session/session-provider'

export function useCommonEntries(song: Song): MenuEntry[] {
  const text = useTranslations()
  const isVisitor = useMe() === null
  const login = writeLoginAddress(usePathname())
  const { playNext, addToQueue } = useQueueSong(song)

  const signedIn = (onSelect: () => void) => (isVisitor ? { href: login } : { onSelect })

  const report: MenuEntry = {
    label: text('songMenu.report'),
    Icon: FlagIcon,
    ...signedIn(() => openWindow({ name: 'report', thing: { kind: 'song', song } })),
  }

  return [
    {
      label: text('songMenu.playNext'),
      Icon: ForwardIcon,
      onSelect: playNext,
    },
    {
      label: text('player.addToQueue'),
      Icon: QueueListIcon,
      onSelect: addToQueue,
    },
    {
      label: text('songMenu.addToPlaylist'),
      Icon: PlusIcon,
      ...signedIn(() => openWindow({ name: 'playlist', songs: [song] })),
    },
    {
      label: text('songMenu.openSong'),
      Icon: MusicalNoteIcon,
      href: writeSongAddress(song.id),
    },
    {
      label: text('songMenu.openMaker'),
      Icon: UserIcon,
      href: writePersonAddress(song.maker.username),
    },
    {
      label: text('songMenu.share'),
      Icon: ShareIcon,
      onSelect: () => openWindow({ name: 'share', thing: { kind: 'song', song } }),
    },
    ...(song.is_mine ? [] : [report]),
  ]
}
