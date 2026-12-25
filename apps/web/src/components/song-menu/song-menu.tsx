'use client'

import { EllipsisHorizontalIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { Menu } from '@/components/menu'
import type { MenuEntry } from '@/components/menu-entry'
import type { Song } from '@/lib/player/song'

import { useCommonEntries } from './use-common-entries'
import { useOwnEntries } from './use-own-entries'

type SongMenuProps = {
  song: Song
  moreEntries?: MenuEntry[]
  onDeleted?: () => void
}

export function SongMenu({ song, moreEntries = [], onDeleted }: SongMenuProps) {
  const text = useTranslations('songMenu')
  const common = useCommonEntries(song)
  const own = useOwnEntries(song, onDeleted)

  return (
    <Menu
      label={song.title}
      trigger={
        <IconButton label={`${text('label')}: ${song.title}`} Icon={EllipsisHorizontalIcon} />
      }
      entries={[...common, ...moreEntries, ...own]}
    />
  )
}
