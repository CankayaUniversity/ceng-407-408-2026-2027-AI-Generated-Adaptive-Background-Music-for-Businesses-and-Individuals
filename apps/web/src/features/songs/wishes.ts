import type { Schema } from '@/lib/api/schema-type'
import { neutralMood, pickMood, type Mood, type RoomMood } from '@/lib/mood'

export const songLengths = ['1', '2', '3'] as const

export type SongLength = (typeof songLengths)[number]

export type Start = {
  mood: Mood
  room: RoomMood | null
}

export type Wishes = Start & {
  words: string
  hasVocals: boolean
  length: SongLength
}

const millisecondsOfMinute = 60_000

export function startFromRoom(room: RoomMood): Start {
  return { mood: pickMood(room), room }
}

export function createWishes(room: RoomMood | undefined): Wishes {
  const start = room ? startFromRoom(room) : { mood: neutralMood, room: null }

  return { ...start, words: '', hasVocals: false, length: '2' }
}

function findLength(milliseconds: number): SongLength {
  const minutes = String(Math.round(milliseconds / millisecondsOfMinute))

  return songLengths.find((length) => length === minutes) ?? '3'
}

function readRoom({ summary, tags, ...plan }: Schema<'Plan'>): RoomMood | null {
  return summary === null || tags === null ? null : { ...pickMood(plan), summary, tags }
}

export function readWishes(plan: Schema<'Plan'>): Wishes {
  return {
    mood: pickMood(plan),
    room: readRoom(plan),
    words: plan.wish,
    hasVocals: !plan.instrumental,
    length: findLength(plan.length_ms),
  }
}

export function writePlan({ mood, room, words, hasVocals, length }: Wishes): Schema<'NewPlan'> {
  return {
    ...mood,
    summary: room?.summary ?? null,
    tags: room?.tags ?? null,
    wish: words.trim(),
    instrumental: !hasVocals,
    length_ms: Number(length) * millisecondsOfMinute,
  }
}
