import type { SongTime } from './crossfade'
import type { Deck, DeckEvent } from './deck'

export type SoundEvent =
  ({ kind: 'time' } & SongTime) | { kind: Exclude<DeckEvent, 'time'> | 'blocked' }

export type SoundEngine = {
  start: (address: string, position: number) => void
  resume: () => void
  pause: () => void
  stop: () => void
  seek: (seconds: number) => void
  prepare: (address: string | null) => void
  canFadeTo: (address: string) => boolean
  fadeTo: (address: string, seconds: number) => void
}

type EngineParts = {
  createDeck: (onEvent: (event: DeckEvent) => void) => Deck
  readClock: () => number
  wake: () => void
}

const expectedProblems = ['AbortError', 'NotSupportedError']

export function createEngine(
  { createDeck, readClock, wake }: EngineParts,
  report: (event: SoundEvent) => void,
): SoundEngine {
  const first = createDeck((event) => hear(first, event))
  const second = createDeck((event) => hear(second, event))

  let active = first
  let other = second
  let nextAddress: string | null = null
  let fadeEnd: number | null = null

  function openNext() {
    if (nextAddress === null) {
      other.close()
    } else if (other.findAddress() !== nextAddress) {
      other.open(nextAddress, 0)
    }
  }

  function stopFade() {
    if (fadeEnd !== null) {
      fadeEnd = null
      other.pause()
      active.setLevel(1)
      openNext()
    }
  }

  function hear(deck: Deck, event: DeckEvent) {
    if (deck !== active) {
      return
    }

    if (fadeEnd !== null && readClock() >= fadeEnd) {
      stopFade()
    }

    report(event === 'time' ? { kind: 'time', ...deck.readTime() } : { kind: event })
  }

  function startSound(deck: Deck) {
    wake()

    deck.play().catch((error: unknown) => {
      if (!(error instanceof DOMException)) {
        throw error
      }

      if (error.name === 'NotAllowedError') {
        report({ kind: 'blocked' })
      } else if (!expectedProblems.includes(error.name)) {
        throw error
      }
    })
  }

  function change() {
    const old = active

    active = other
    other = old
  }

  const canFadeTo = (address: string) => other.findAddress() === address && other.isReady()

  return {
    start: (address, position) => {
      stopFade()

      if (canFadeTo(address)) {
        active.pause()
        change()
        active.seek(position)
      } else if (active.findAddress() === address && active.isReady()) {
        active.seek(position)
      } else {
        active.open(address, position)
      }

      active.setLevel(1)
      startSound(active)
    },
    resume: () => startSound(active),
    pause: () => {
      stopFade()
      active.pause()
    },
    stop: () => {
      stopFade()
      nextAddress = null
      active.close()
      other.close()
    },
    seek: (seconds) => {
      stopFade()
      active.seek(seconds)
    },
    prepare: (address) => {
      nextAddress = address

      if (fadeEnd === null) {
        openNext()
      }
    },
    canFadeTo,
    fadeTo: (address, seconds) => {
      stopFade()

      if (canFadeTo(address)) {
        change()
        active.seek(0)
        other.fade('out', seconds)
        active.fade('in', seconds)
        fadeEnd = readClock() + seconds
        startSound(active)
      }
    },
  }
}
