import { beforeEach, expect, test } from 'vitest'

import { createEngine, type SoundEngine, type SoundEvent } from '../../../src/lib/player/engine'
import { SilentDeck } from './silent-deck'

let decks: SilentDeck[]
let events: SoundEvent[]
let clock: number
let engine: SoundEngine

beforeEach(() => {
  decks = []
  events = []
  clock = 0

  engine = createEngine(
    {
      createDeck: (emit) => {
        const deck = new SilentDeck(emit)

        decks.push(deck)

        return deck
      },
      readClock: () => clock,
      wake: () => events.push({ kind: 'waiting' }),
    },
    (event) => events.push(event),
  )
})

const readDecks = () => decks.map(({ address, state, level }) => [address, state, level])

test('the next song is loaded while the first one plays', () => {
  engine.start('a', 0)
  engine.prepare('b')

  expect(readDecks()).toEqual([
    ['a', 'playing', 1],
    ['b', 'silent', 1],
  ])
})

test('the next song starts on the other deck, without a new load', () => {
  engine.start('a', 0)
  engine.prepare('b')
  engine.start('b', 0)
  engine.prepare('c')

  expect(readDecks()).toEqual([
    ['c', 'silent', 1],
    ['b', 'playing', 1],
  ])
})

test('a song that is not loaded yet is loaded again', () => {
  engine.start('a', 0)
  engine.prepare('b')
  decks.forEach((deck) => (deck.loads = false))
  engine.start('b', 12)

  expect(decks[0]).toMatchObject({ address: 'b', state: 'playing', position: 12 })
})

test('both songs play during a fade, and the clock ends it', () => {
  engine.start('a', 0)
  engine.prepare('b')
  engine.fadeTo('b', 6)
  engine.prepare('c')

  expect(readDecks()).toEqual([
    ['a', 'playing', 'out'],
    ['b', 'playing', 'in'],
  ])

  clock = 5
  decks[1]?.emit('time')
  expect(decks[0]?.state).toBe('playing')

  clock = 6
  decks[1]?.emit('time')

  expect(readDecks()).toEqual([
    ['c', 'silent', 'out'],
    ['b', 'playing', 1],
  ])
})

test('a pause during a fade stops both songs', () => {
  engine.start('a', 0)
  engine.prepare('b')
  engine.fadeTo('b', 6)
  engine.pause()

  expect(decks.map(({ state }) => state)).toEqual(['silent', 'silent'])
})

test('only the song that the person hears reports events', () => {
  engine.start('a', 0)
  engine.prepare('b')
  events = []
  decks[1]?.emit('failed')
  decks[0]?.emit('time')

  expect(events).toEqual([{ kind: 'time', position: 0, length: 100 }])
})

test('a browser that blocks the sound is reported, a stopped load is not', async () => {
  const [deck] = decks

  if (deck) {
    deck.problem = new DOMException('', 'AbortError')
    engine.start('a', 0)
    await Promise.resolve()
    deck.problem = new DOMException('', 'NotAllowedError')
    engine.resume()
  }

  await expect.poll(() => events.filter(({ kind }) => kind === 'blocked')).toHaveLength(1)
})
