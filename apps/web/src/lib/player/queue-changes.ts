import type { Queue, QueueEntry } from './queue'
import type { Song } from './song'

type Place = 'first' | 'afterAdded' | 'last'

function findPlace({ list, upcoming }: Queue, place: Place): number {
  switch (place) {
    case 'first':
      return 0
    case 'afterAdded':
      return upcoming.findLastIndex(({ key }) => !list.some((entry) => entry.key === key)) + 1
    case 'last':
      return upcoming.length
  }
}

function insert(queue: Queue, songs: readonly Song[], place: Place) {
  const added = songs.map((song, step) => ({ key: queue.nextKey + step, song }))
  const [first, ...rest] = queue.current ? [queue.current, ...added] : added

  const changed = {
    ...queue,
    current: first ?? null,
    upcoming: queue.upcoming.toSpliced(findPlace(queue, place), 0, ...rest),
    nextKey: queue.nextKey + songs.length,
  }

  return { added, changed }
}

export function addNext(queue: Queue, songs: readonly Song[]): Queue {
  return insert(queue, songs, 'first').changed
}

export function addLater(queue: Queue, songs: readonly Song[]): Queue {
  return insert(queue, songs, 'afterAdded').changed
}

export function extendList(queue: Queue, songs: readonly Song[]): Queue {
  const { list, past, current, upcoming } = queue
  const known = [...list, ...past, ...upcoming, ...(current ? [current] : [])]
  const knownSongs = new Set(known.map(({ song }) => song.id))

  const { added, changed } = insert(
    queue,
    songs.filter(({ id }) => !knownSongs.has(id)),
    'last',
  )

  return { ...changed, list: [...list, ...added] }
}

export function removeEntry(queue: Queue, key: number): Queue {
  const isKept = (entry: QueueEntry) => entry.key !== key

  return { ...queue, list: queue.list.filter(isKept), upcoming: queue.upcoming.filter(isKept) }
}

export function moveEntry(queue: Queue, key: number, place: number): Queue {
  const entry = queue.upcoming.find((other) => other.key === key)

  if (!entry) {
    return queue
  }

  const others = queue.upcoming.filter((other) => other !== entry)

  return { ...queue, upcoming: others.toSpliced(place, 0, entry) }
}

export function clearUpcoming(queue: Queue): Queue {
  const { list, current } = queue

  return {
    ...queue,
    list: list.filter((entry) => entry.key === current?.key),
    upcoming: [],
    nextRound: [],
  }
}

export function replaceUpcoming(queue: Queue, songs: readonly Song[]): Queue {
  const { added, changed } = insert(
    clearUpcoming(queue),
    songs.filter(({ id }) => id !== queue.current?.song.id),
    'last',
  )

  return { ...changed, list: [...changed.list, ...added] }
}

function changeEntries(
  queue: Queue,
  change: (entries: readonly QueueEntry[]) => readonly QueueEntry[],
): Queue {
  return {
    ...queue,
    list: change(queue.list),
    past: change(queue.past),
    upcoming: change(queue.upcoming),
    nextRound: change(queue.nextRound),
  }
}

function changeSong(queue: Queue, songId: string, change: (song: Song) => Song): Queue {
  const update = (entry: QueueEntry) =>
    entry.song.id === songId ? { ...entry, song: change(entry.song) } : entry

  const changed = changeEntries(queue, (entries) => entries.map(update))

  return { ...changed, current: queue.current && update(queue.current) }
}

export function updateSong(queue: Queue, song: Song): Queue {
  return changeSong(queue, song.id, () => song)
}

export function likeSong(queue: Queue, songId: string, isLiked: boolean): Queue {
  return changeSong(queue, songId, (song) => ({ ...song, is_liked: isLiked }))
}

export function removeSong(queue: Queue, songId: string): Queue {
  return changeEntries(queue, (entries) => entries.filter(({ song }) => song.id !== songId))
}
