import { SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'

import type { ChosenSong } from './use-make-songs'

type MakeButtonProps = {
  songs: readonly ChosenSong[]
  isSending: boolean
  onMake: (songs: readonly ChosenSong[]) => Promise<void>
}

export function MakeButton({ songs, isSending, onMake }: MakeButtonProps) {
  const text = useTranslations('plan')
  const hasBlankText = songs.some(({ description }) => description.trim() === '')

  return (
    <Button
      look="primary"
      isWide
      disabled={isSending || hasBlankText}
      onClick={() => void onMake(songs)}
    >
      <SparklesIcon aria-hidden="true" />

      {text('makeAll', { count: songs.length })}
    </Button>
  )
}
