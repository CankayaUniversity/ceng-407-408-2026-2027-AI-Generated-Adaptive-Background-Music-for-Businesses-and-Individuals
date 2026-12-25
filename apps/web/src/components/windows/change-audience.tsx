import { useTranslations } from 'next-intl'

import { visibilities } from '@/lib/choices'

import { ChooseAudience } from './choose-audience'
import type { SongOrPlaylist } from './thing'
import { closeWindow } from './window-store'

export function ChangeAudience({ thing }: { thing: SongOrPlaylist }) {
  const text = useTranslations('shared')

  return (
    <ChooseAudience
      thing={thing}
      audiences={visibilities}
      action={text('save')}
      onChanged={closeWindow}
    />
  )
}
