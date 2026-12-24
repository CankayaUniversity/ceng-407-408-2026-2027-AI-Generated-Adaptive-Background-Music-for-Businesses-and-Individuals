import { useCallback, useEffect, useRef, useState } from 'react'

type SoundEvents = {
  onTime: (position: number, duration: number) => void
  onEnd: () => void
}

function startSound(audio: HTMLAudioElement) {
  audio.play().catch((error: unknown) => {
    if (!(error instanceof DOMException)) {
      throw error
    }
  })
}

export function useSound(level: number, events: SoundEvents) {
  const decks = useRef<HTMLAudioElement[]>([])
  const active = useRef(0)
  const fade = useRef<number>(undefined)
  const latest = useRef({ level, events })
  const [status, setStatus] = useState({ isPlaying: false, position: 0, duration: 0 })

  const findDeck = useCallback(() => decks.current[active.current], [])

  const endFade = useCallback(() => {
    window.clearInterval(fade.current)
    decks.current[1 - active.current]?.pause()
    const audio = findDeck()

    if (audio) {
      audio.volume = latest.current.level
    }
  }, [findDeck])

  useEffect(() => {
    latest.current = { level, events }
    const audio = findDeck()

    if (audio) {
      audio.volume = level
    }
  }, [level, events, findDeck])

  useEffect(() => {
    decks.current = [new Audio(), new Audio()]

    const report = ({ currentTarget }: Event) => {
      const audio = findDeck()

      if (!audio || currentTarget !== audio) {
        return
      }

      const duration = Number.isFinite(audio.duration) ? audio.duration : 0

      setStatus({ isPlaying: !audio.paused, position: audio.currentTime, duration })
      latest.current.events.onTime(audio.currentTime, duration)

      if (audio.ended) {
        latest.current.events.onEnd()
      }
    }

    const names = ['play', 'pause', 'timeupdate', 'loadedmetadata']

    decks.current.forEach((deck) => names.forEach((name) => deck.addEventListener(name, report)))

    return () => {
      window.clearInterval(fade.current)
      decks.current.forEach((deck) => deck.pause())
    }
  }, [findDeck])

  const load = useCallback(
    (address: string, fadeSeconds: number) => {
      endFade()
      const old = findDeck()
      const isFading = fadeSeconds > 0 && old !== undefined && !old.paused

      if (isFading) {
        active.current = 1 - active.current
      }

      const audio = findDeck()

      if (!audio) {
        return
      }

      audio.src = address
      audio.volume = isFading ? 0 : latest.current.level
      startSound(audio)

      if (isFading) {
        const startedAt = performance.now()

        fade.current = window.setInterval(() => {
          const done = Math.min(1, (performance.now() - startedAt) / (fadeSeconds * 1000))

          old.volume = latest.current.level * (1 - done)
          audio.volume = latest.current.level * done

          if (done === 1) {
            endFade()
          }
        }, 100)
      }
    },
    [endFade, findDeck],
  )

  const toggle = useCallback(() => {
    const audio = findDeck()

    if (audio?.paused) {
      startSound(audio)
    } else {
      endFade()
      audio?.pause()
    }
  }, [endFade, findDeck])

  const seek = useCallback(
    (seconds: number) => {
      const audio = findDeck()

      if (audio) {
        endFade()
        audio.currentTime = seconds
      }
    },
    [endFade, findDeck],
  )

  return { ...status, load, toggle, seek }
}
