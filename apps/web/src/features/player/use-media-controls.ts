import { useTranslations } from 'next-intl'
import { useEffect } from 'react'

import type { usePlayerEngine } from './use-player-engine'

function usesKeys(target: EventTarget | null, key: string) {
  const owners =
    key === ' ' ? 'input, select, textarea, button, a, summary' : 'input, select, textarea'

  return target instanceof Element && target.closest(owners) !== null
}

export function useMediaControls(player: ReturnType<typeof usePlayerEngine>) {
  const text = useTranslations()
  const { current } = player.playlist

  useEffect(() => {
    if (!current) {
      return
    }

    const actions: Record<string, () => void> = {
      ' ': player.toggle,
      ArrowLeft: () => player.seek(Math.max(0, player.position - 5)),
      ArrowRight: () => player.seek(Math.min(player.duration, player.position + 5)),
      m: () => player.setVolume(player.volume === 0 ? 0.7 : 0),
      n: player.next,
      p: player.previous,
    }

    const press = (event: KeyboardEvent) => {
      const action = actions[event.key]
      const isShortcut = !event.ctrlKey && !event.metaKey && !event.altKey

      if (action && isShortcut && !usesKeys(event.target, event.key)) {
        event.preventDefault()
        action()
      }
    }

    window.addEventListener('keydown', press)

    return () => window.removeEventListener('keydown', press)
  }, [current, player])

  useEffect(() => {
    if (!current || !('mediaSession' in navigator)) {
      return
    }

    navigator.mediaSession.metadata = new MediaMetadata({
      title: text(`player.songs.${current}`),
      artist: text('app.name'),
    })

    navigator.mediaSession.setActionHandler('play', player.toggle)
    navigator.mediaSession.setActionHandler('pause', player.toggle)
    navigator.mediaSession.setActionHandler('nexttrack', player.next)
    navigator.mediaSession.setActionHandler('previoustrack', player.previous)
  }, [current, player, text])
}
