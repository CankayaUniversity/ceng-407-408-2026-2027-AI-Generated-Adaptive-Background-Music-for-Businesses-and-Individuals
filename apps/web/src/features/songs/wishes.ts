import type { Schema } from '@/lib/api/schema-type'
import { neutralMood, pickMood, type Mood, type RoomMood } from '@/lib/mood'
import { readSound, usualSound, writeSound, type Sound } from '@/lib/song-sound'

export type Start = {
  mood: Mood
  room: RoomMood | null
}

export type Wishes = Start &
  Sound & {
    words: string
  }

export function startFromRoom(room: RoomMood): Start {
  return { mood: pickMood(room), room }
}

export function createWishes(room: RoomMood | undefined): Wishes {
  const start = room ? startFromRoom(room) : { mood: neutralMood, room: null }

  return { ...start, ...usualSound, words: '' }
}

function readRoom({
  mood_name: name,
  place,
  summary,
  tags,
  ...plan
}: Schema<'Plan'>): RoomMood | null {
  return name === null || summary === null || tags === null
    ? null
    : { ...pickMood(plan), place, name, summary, tags }
}

export function readWishes(plan: Schema<'Plan'>): Wishes {
  return { mood: pickMood(plan), room: readRoom(plan), words: plan.wish, ...readSound(plan) }
}

export function writePlan({ mood, room, words, ...sound }: Wishes): Schema<'NewPlan'> {
  return {
    ...mood,
    ...writeSound(sound),
    mood_name: room?.name ?? null,
    place: room?.place ?? null,
    summary: room?.summary ?? null,
    tags: room?.tags ?? null,
    wish: words.trim(),
  }
}
