import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { createDeck, type Deck, type DeckEvent } from '../../../src/lib/player/deck'

class SilentAudio extends EventTarget {
  paused = false
  loads = 0

  load() {
    this.loads += 1
  }
}

class SilentNode {
  connect() {
    return this
  }
}

let audio: SilentAudio
let events: DeckEvent[]
let deck: Deck

beforeEach(() => {
  audio = new SilentAudio()
  events = []

  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('AudioContext', SilentNode)
  vi.stubGlobal('GainNode', SilentNode)
  vi.stubGlobal('MediaElementAudioSourceNode', SilentNode)

  vi.stubGlobal('Audio', function createAudio() {
    return audio
  })

  const context = new AudioContext()

  deck = createDeck(context, new GainNode(context), (event) => events.push(event))
})

afterEach(() => vi.unstubAllGlobals())

test('a song that stops because the page closes has not failed', () => {
  deck.open('a', 0)
  window.dispatchEvent(new Event('beforeunload'))
  audio.dispatchEvent(new Event('error'))

  deck.open('b', 0)
  audio.dispatchEvent(new Event('error'))

  expect(events).toEqual(['interrupted', 'failed'])
})

test('a pause just before the sound starts keeps the song silent', () => {
  deck.open('a', 0)
  audio.paused = true
  audio.dispatchEvent(new Event('playing'))

  expect(events).toEqual([])
})
