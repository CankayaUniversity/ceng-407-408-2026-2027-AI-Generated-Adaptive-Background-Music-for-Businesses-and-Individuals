import { createDeck, setGain } from './deck'
import { createEngine, type SoundEngine, type SoundEvent } from './engine'

const quietSeconds = 0.2

export type Sound = SoundEngine & {
  setVolume: (volume: number) => void
  fadeOut: (seconds: number) => void
  endFadeOut: () => void
}

export function createSound(report: (event: SoundEvent) => void): Sound {
  const context = new AudioContext()
  const volumeGain = new GainNode(context)
  const sleepGain = new GainNode(context)

  sleepGain.connect(volumeGain).connect(context.destination)

  const engine = createEngine(
    {
      createDeck: (onEvent) => createDeck(context, sleepGain, onEvent),
      readClock: () => context.currentTime,
      wake: () => {
        void context.resume()
      },
    },
    report,
  )

  return {
    ...engine,
    setVolume: (volume) => setGain(volumeGain, volume ** 2),
    fadeOut: (seconds) => {
      setGain(sleepGain, 1)
      sleepGain.gain.linearRampToValueAtTime(0, context.currentTime + seconds)
    },
    endFadeOut: () => {
      sleepGain.gain.cancelScheduledValues(0)
      sleepGain.gain.setValueAtTime(1, context.currentTime + quietSeconds)
    },
  }
}
