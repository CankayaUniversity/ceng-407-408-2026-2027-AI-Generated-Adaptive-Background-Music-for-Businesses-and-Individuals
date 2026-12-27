import type { Route } from 'next'
import { useTranslations } from 'next-intl'

import {
  helpAddress,
  ownSongsAddress,
  writePersonAddress,
  writePlaylistAddress,
  writeSongAddress,
} from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

type News = {
  words: string
  address: Route
}

function findAddress({ song, playlist, person }: Schema<'Notification'>): Route | null {
  if (song) {
    return writeSongAddress(song.id)
  }

  if (playlist) {
    return writePlaylistAddress(playlist.id)
  }

  return person && writePersonAddress(person.username)
}

export function useNews(): (notification: Schema<'Notification'>) => News {
  const text = useTranslations('notifications')

  return (notification) => {
    const { kind, person, song, playlist } = notification
    const name = person?.name ?? text('someone')
    const title = song?.title ?? playlist?.title ?? ''
    const named = { title, isNamed: title === '' ? 'no' : 'yes' }
    const address = findAddress(notification)

    switch (kind) {
      case 'song_ready':
        return { words: text('news.songReady', named), address: address ?? ownSongsAddress }
      case 'song_failed':
        return { words: text('news.songFailed', named), address: ownSongsAddress }
      case 'new_follower':
        return { words: text('news.newFollower', { name }), address: address ?? '/profile' }
      case 'playlist_copied':
        return {
          words: text('news.playlistCopied', { name, ...named }),
          address: playlist ? writePlaylistAddress(playlist.id) : '/library',
        }
      case 'report_decided':
        return { words: text('news.reportDecided', named), address: address ?? helpAddress }
      case 'report_accepted':
        return { words: text('news.reportAccepted', named), address: helpAddress }
      case 'report_refused':
        return { words: text('news.reportRefused', named), address: helpAddress }
      case 'content_hidden':
        return { words: text('news.contentHidden', named), address: helpAddress }
      case 'content_shown':
        return { words: text('news.contentShown', named), address: address ?? helpAddress }
      case 'question_read':
        return { words: text('news.questionRead'), address: helpAddress }
    }
  }
}
