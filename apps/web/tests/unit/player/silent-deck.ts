import type { Deck, DeckEvent } from '../../../src/lib/player/deck'

export class SilentDeck implements Deck {
  address: string | null = null
  position = 0
  level: number | 'in' | 'out' = 1
  state: 'silent' | 'playing' = 'silent'
  loads = true
  problem: DOMException | null = null

  constructor(readonly emit: (event: DeckEvent) => void) {}

  findAddress = () => this.address
  readTime = () => ({ position: this.position, length: 100 })
  isReady = () => this.loads && this.address !== null

  open = (address: string, position: number) => {
    this.address = address
    this.position = position
    this.state = 'silent'
  }

  close = () => {
    this.address = null
  }

  play = () => {
    if (this.problem) {
      return Promise.reject(this.problem)
    }

    this.state = 'playing'

    return Promise.resolve()
  }

  pause = () => {
    this.state = 'silent'
  }

  seek = (seconds: number) => {
    this.position = seconds
  }

  setLevel = (level: 0 | 1) => {
    this.level = level
  }

  fade = (direction: 'in' | 'out') => {
    this.level = direction
  }
}
