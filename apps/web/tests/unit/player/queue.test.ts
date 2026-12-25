import { expect, test } from 'vitest'

import {
  arrange,
  emptyQueue,
  goBack,
  goForward,
  jumpTo,
  startQueue,
  type Mix,
  type Queue,
  type QueueEntry,
} from '../../../src/lib/player/queue'
import {
  addLater,
  addNext,
  clearUpcoming,
  extendList,
  moveEntry,
  removeEntry,
  removeSong,
  updateSong,
} from '../../../src/lib/player/queue-changes'
import { createSong, createSongs } from './songs'

const reverse: Mix = (entries) => entries.toReversed()

function writeIds(entries: readonly QueueEntry[]) {
  return entries.map(({ song }) => song.id).join('')
}

function read({ past, current, upcoming }: Queue) {
  return `${writeIds(past)}|${current?.song.id ?? ''}|${writeIds(upcoming)}`
}

function findKey(queue: Queue, id: string) {
  return queue.upcoming.find(({ song }) => song.id === id)?.key ?? 0
}

const start = (ids: string, place: number, mix: Mix | null = null) =>
  startQueue(emptyQueue, createSongs(ids), place, mix)

test('a list goes on after the chosen song', () => {
  const queue = start('abcd', 1)

  expect(read(queue)).toBe('|b|cd')
  expect(read(goForward(queue) ?? emptyQueue)).toBe('b|c|d')
})

test('the last song has no next song', () => {
  expect(goForward(start('ab', 1))).toBeNull()
})

test('previous goes to the song before, also to a song before the start', () => {
  const second = goForward(start('abcd', 1)) ?? emptyQueue
  const first = goBack(second, false) ?? emptyQueue

  expect(read(first)).toBe('|b|cd')
  expect(read(goBack(first, false) ?? emptyQueue)).toBe('|a|bcd')
})

test('the first song has no song before', () => {
  expect(goBack(start('ab', 0), false)).toBeNull()
})

test('added songs play in their order before the rest of the list', () => {
  const later = addLater(addLater(start('abc', 0), createSongs('x')), createSongs('y'))

  expect(read(later)).toBe('|a|xybc')
  expect(read(addNext(later, createSongs('z')))).toBe('|a|zxybc')
})

test('the first song that is added to an empty queue is the current song', () => {
  expect(read(addLater(emptyQueue, createSongs('ab')))).toBe('|a|b')
})

test('mixed order has each other song one time and keeps added songs first', () => {
  expect(read(start('abcd', 1, reverse))).toBe('|b|dca')

  const second = goForward(start('abcd', 0)) ?? emptyQueue

  expect(read(arrange(addLater(second, createSongs('x')), reverse))).toBe('a|b|xdc')
})

test('the listed order comes back after the current song', () => {
  const mixed = goForward(start('abcd', 0, reverse)) ?? emptyQueue

  expect(read(mixed)).toBe('a|d|cb')
  expect(read(arrange(mixed, null))).toBe('a|d|')

  const added = goForward(addNext(start('abcd', 1), createSongs('x'))) ?? emptyQueue

  expect(read(arrange(arrange(added, reverse), null))).toBe('b|x|cd')
})

test('a jump leaves out the listed songs before it and keeps the added songs', () => {
  const queue = addLater(start('abcd', 0), createSongs('x'))

  expect(read(jumpTo(queue, findKey(queue, 'c')))).toBe('a|c|xd')
})

test('a song moves to another place, goes away and stays away', () => {
  const queue = start('abcd', 0)
  const moved = moveEntry(queue, findKey(queue, 'd'), 0)
  const removed = removeEntry(moved, findKey(moved, 'c'))

  expect(read(moved)).toBe('|a|dbc')
  expect(read(removed)).toBe('|a|db')
  expect(read(arrange(removed, null))).toBe('|a|bd')
})

test('a cleared queue keeps the current song', () => {
  const cleared = clearUpcoming(start('abcd', 1))

  expect(read(cleared)).toBe('|b|')
  expect(read(arrange(cleared, reverse))).toBe('|b|')
})

test('similar songs come last, without the songs that are known', () => {
  const queue = goForward(start('ab', 0)) ?? emptyQueue

  expect(read(extendList(queue, createSongs('acbd')))).toBe('a|b|cd')
})

test('a new name of a song shows at each place of the queue', () => {
  const queue = goForward(addLater(start('ab', 0), createSongs('a'))) ?? emptyQueue
  const { list, past, current } = updateSong(queue, createSong('a', { title: 'New name' }))
  const titles = [...list, ...past, ...(current ? [current] : [])].map(({ song }) => song.title)

  expect(titles).toEqual(['New name', 'Song b', 'New name', 'New name'])
})

test('a deleted song leaves the queue, but the song that plays goes on', () => {
  const queue = addLater(start('abc', 0), createSongs('ab'))
  const shorter = removeSong(removeSong(queue, 'b'), 'a')

  expect(read(shorter)).toBe('|a|c')
  expect(writeIds(shorter.list)).toBe('c')
})
