import { useTranslations } from 'next-intl'

import { usePlayer } from '@/lib/player/player'
import type { Song } from '@/lib/player/song'

import { useMessages } from './use-messages'

export function useQueueSong(song: Song) {
  const text = useTranslations('songMenu')
  const { showMessage } = useMessages()
  const playNext = usePlayer((player) => player.playNext)
  const addToQueue = usePlayer((player) => player.addToQueue)

  const queueWith = (add: (songs: readonly Song[]) => void) => () => {
    add([song])
    showMessage(text('queued', { title: song.title }))
  }

  return { playNext: queueWith(playNext), addToQueue: queueWith(addToQueue) }
}
