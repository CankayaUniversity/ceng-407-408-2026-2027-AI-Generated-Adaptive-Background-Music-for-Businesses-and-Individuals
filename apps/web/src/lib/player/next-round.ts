import type { PlayerState } from './player-state'
import { mixEntries, type Queue } from './queue'

export function planNextRound(queue: Queue, { repeat, isShuffled }: PlayerState): Queue {
  if (repeat === 'off' || queue.upcoming.length > 0) {
    return queue.nextRound.length === 0 ? queue : { ...queue, nextRound: [] }
  }

  return queue.nextRound.length > 0
    ? queue
    : { ...queue, nextRound: isShuffled ? mixEntries(queue.list) : queue.list }
}
