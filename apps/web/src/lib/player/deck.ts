import { drawFade, type SongTime } from './crossfade'

type DeckProblem = 'failed' | 'interrupted'

export type DeckEvent = 'time' | 'playing' | 'waiting' | 'paused' | 'ended' | DeckProblem

export type Deck = {
  findAddress: () => string | null
  readTime: () => SongTime
  isReady: () => boolean
  open: (address: string, position: number) => void
  close: () => void
  play: () => Promise<void>
  pause: () => void
  seek: (seconds: number) => void
  setLevel: (level: 0 | 1) => void
  fade: (direction: 'in' | 'out', seconds: number) => void
}

const eventNames: [string, DeckEvent][] = [
  ['timeupdate', 'time'],
  ['waiting', 'waiting'],
  ['ended', 'ended'],
]

export function setGain(gain: GainNode, level: number) {
  gain.gain.cancelScheduledValues(0)
  gain.gain.setValueAtTime(level, gain.context.currentTime)
}

function report(audio: HTMLAudioElement, onEvent: (event: DeckEvent) => void) {
  eventNames.forEach(([name, event]) => audio.addEventListener(name, () => onEvent(event)))

  audio.addEventListener('playing', () => {
    if (!audio.paused) {
      onEvent('playing')
    }
  })

  audio.addEventListener('pause', () => {
    if (audio.paused && !audio.ended) {
      onEvent('paused')
    }
  })
}

export function createDeck(
  context: AudioContext,
  output: AudioNode,
  onEvent: (event: DeckEvent) => void,
): Deck {
  const audio = new Audio()
  const gain = new GainNode(context)
  let address: string | null = null
  let startsAt = 0
  let problem: DeckProblem = 'failed'

  audio.preload = 'auto'
  new MediaElementAudioSourceNode(context, { mediaElement: audio }).connect(gain).connect(output)
  report(audio, onEvent)

  audio.addEventListener('error', () => onEvent(problem))

  window.addEventListener('beforeunload', () => {
    problem = 'interrupted'
  })

  audio.addEventListener('loadedmetadata', () => {
    if (startsAt > 0) {
      audio.currentTime = startsAt
      startsAt = 0
    }
  })

  return {
    findAddress: () => address,
    readTime: () => ({
      position: audio.currentTime,
      length: Number.isFinite(audio.duration) ? audio.duration : 0,
    }),
    isReady: () => audio.error === null && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA,
    open: (nextAddress, position) => {
      address = nextAddress
      startsAt = position
      problem = 'failed'
      audio.src = nextAddress
      audio.load()
    },
    close: () => {
      address = null
      audio.removeAttribute('src')
      audio.load()
    },
    play: () => audio.play(),
    pause: () => audio.pause(),
    seek: (seconds) => {
      if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) {
        audio.currentTime = seconds
      } else {
        startsAt = seconds
      }
    },
    setLevel: (level) => setGain(gain, level),
    fade: (direction, seconds) => {
      gain.gain.cancelScheduledValues(0)
      gain.gain.setValueCurveAtTime(drawFade(direction), context.currentTime, seconds)
    },
  }
}
