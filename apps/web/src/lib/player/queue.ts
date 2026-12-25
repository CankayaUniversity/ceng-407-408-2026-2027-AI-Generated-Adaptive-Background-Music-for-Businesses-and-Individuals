import type { Song } from './song'

export type QueueEntry = { key: number; song: Song }

export type Queue = {
  list: readonly QueueEntry[]
  past: readonly QueueEntry[]
  current: QueueEntry | null
  upcoming: readonly QueueEntry[]
  nextRound: readonly QueueEntry[]
  nextKey: number
}

export type Mix = (entries: readonly QueueEntry[]) => readonly QueueEntry[]

export const emptyQueue: Queue = {
  list: [],
  past: [],
  current: null,
  upcoming: [],
  nextRound: [],
  nextKey: 1,
}

const mostPast = 200

export function mixEntries(entries: readonly QueueEntry[]): readonly QueueEntry[] {
  return entries
    .map((entry) => ({ entry, rank: Math.random() }))
    .sort((left, right) => left.rank - right.rank)
    .map(({ entry }) => entry)
}

function has(entries: readonly QueueEntry[], { key }: QueueEntry): boolean {
  return entries.some((entry) => entry.key === key)
}

function makeEntries(queue: Queue, songs: readonly Song[]): readonly QueueEntry[] {
  return songs.map((song, place) => ({ key: queue.nextKey + place, song }))
}

function addToPast({ past, current }: Queue): readonly QueueEntry[] {
  return current ? [...past, current].slice(-mostPast) : past
}

export function startQueue(
  queue: Queue,
  songs: readonly Song[],
  start: number,
  mix: Mix | null,
): Queue {
  const list = makeEntries(queue, songs)
  const others = list.filter((_, place) => place !== start)

  return {
    list,
    past: [],
    current: list[start] ?? null,
    upcoming: mix ? mix(others) : list.slice(start + 1),
    nextRound: [],
    nextKey: queue.nextKey + songs.length,
  }
}

export function goForward(queue: Queue): Queue | null {
  const [next, ...upcoming] = queue.upcoming
  const [first, ...round] = queue.nextRound

  if (next) {
    return { ...queue, past: addToPast(queue), current: next, upcoming }
  }

  return first ? { ...queue, past: [], current: first, upcoming: round, nextRound: [] } : null
}

function findEarlier({ list, past, current }: Queue, isMixed: boolean): QueueEntry | undefined {
  const last = past.at(-1)

  if (last || isMixed) {
    return last
  }

  return list[list.findIndex((entry) => entry.key === current?.key) - 1]
}

export function goBack(queue: Queue, isMixed: boolean): Queue | null {
  const earlier = findEarlier(queue, isMixed)

  if (!earlier || !queue.current) {
    return null
  }

  return {
    ...queue,
    past: queue.past.slice(0, -1),
    current: earlier,
    upcoming: [queue.current, ...queue.upcoming],
  }
}

export function goBackTo(queue: Queue, key: number): Queue | null {
  let earlier: Queue | null = queue

  while (earlier && earlier.current?.key !== key) {
    earlier = goBack(earlier, true)
  }

  return earlier
}

export function jumpTo(queue: Queue, key: number): Queue {
  const place = queue.upcoming.findIndex((entry) => entry.key === key)
  const current = queue.upcoming[place]

  if (!current) {
    return queue
  }

  const waiting = queue.upcoming.slice(0, place).filter((entry) => !has(queue.list, entry))

  return {
    ...queue,
    past: addToPast(queue),
    current,
    upcoming: [...waiting, ...queue.upcoming.slice(place + 1)],
  }
}

function findRest({ list, past, current }: Queue): readonly QueueEntry[] {
  const anchor = [...past, ...(current ? [current] : [])].findLast((entry) => has(list, entry))

  return anchor ? list.slice(list.findIndex(({ key }) => key === anchor.key) + 1) : list
}

export function arrange(queue: Queue, mix: Mix | null): Queue {
  const added = queue.upcoming.filter((entry) => !has(queue.list, entry))
  const heard = addToPast(queue)
  const rest = mix ? mix(queue.list.filter((entry) => !has(heard, entry))) : findRest(queue)

  return { ...queue, upcoming: [...added, ...rest], nextRound: [] }
}
