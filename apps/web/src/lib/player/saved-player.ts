import { genres, visibilities } from '../choices'
import { parseJson } from '../parse-json'

import { repeats, type Player, type SavedPlayer } from './player-state'
import type { QueueEntry } from './queue'
import type { Song } from './song'

type Fields = Partial<Record<string, unknown>>

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOneOf<Value extends string>(values: readonly Value[], value: unknown): value is Value {
  return values.some((known) => known === value)
}

function isMaker(value: unknown): value is Song['maker'] {
  return (
    isFields(value) &&
    typeof value.name === 'string' &&
    typeof value.username === 'string' &&
    (value.picture === null || typeof value.picture === 'string')
  )
}

function isSong(value: unknown): value is Song {
  return (
    isFields(value) &&
    [value.id, value.title].every((text) => typeof text === 'string') &&
    [value.valence, value.energy, value.texture, value.length_ms].every(Number.isFinite) &&
    [value.is_liked, value.is_mine].every((answer) => typeof answer === 'boolean') &&
    isOneOf(genres, value.genre) &&
    isOneOf(visibilities, value.visibility) &&
    isMaker(value.maker)
  )
}

function isEntry(value: unknown): value is QueueEntry {
  return isFields(value) && typeof value.key === 'number' && isSong(value.song)
}

function isEntries(value: unknown): value is QueueEntry[] {
  return Array.isArray(value) && value.every(isEntry)
}

function isQueue(value: unknown): value is SavedPlayer['queue'] {
  return (
    isFields(value) &&
    [value.list, value.past, value.upcoming, value.nextRound].every(isEntries) &&
    (value.current === null || isEntry(value.current)) &&
    typeof value.nextKey === 'number'
  )
}

function isSavedPlayer(value: unknown): value is SavedPlayer {
  return (
    isFields(value) &&
    isQueue(value.queue) &&
    (value.source === null || typeof value.source === 'string') &&
    [value.position, value.volume].every(Number.isFinite) &&
    [value.isMuted, value.isShuffled].every((answer) => typeof answer === 'boolean') &&
    isOneOf(repeats, value.repeat)
  )
}

export function readSavedPlayer(text: string): SavedPlayer | null {
  const parsed = parseJson(text)
  const value = isFields(parsed) && !('source' in parsed) ? { ...parsed, source: null } : parsed

  return isSavedPlayer(value) ? value : null
}

export function writeSavedPlayer(player: Player): string {
  const { queue, source, position, volume, isMuted, isShuffled, repeat } = player
  const saved: SavedPlayer = { queue, source, position, volume, isMuted, isShuffled, repeat }

  return JSON.stringify(saved)
}
