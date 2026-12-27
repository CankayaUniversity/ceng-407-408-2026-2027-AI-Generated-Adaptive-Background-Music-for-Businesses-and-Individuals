import type { Schema } from '@/lib/api/schema-type'
import { neutralMood, pickMood, type Mood, type RoomMood } from '@/lib/mood'
import { readSound, usualSound, writeSound, type Sound } from '@/lib/song-sound'

export type Start = {
  mood: Mood
  room: RoomMood | null
  place: string | null
}

type Details = Sound & {
  words: string
}

export type Wishes = Start & Details

export type WishesChange = Start | Partial<Details>

export function startFromMood(mood: Mood, room: RoomMood | null): Start {
  return { mood, room, place: room?.place ?? null }
}

export function startFromRoom(room: RoomMood): Start {
  return startFromMood(pickMood(room), room)
}

export function createWishes(room: RoomMood | undefined): Wishes {
  const start = room ? startFromRoom(room) : startFromMood(neutralMood, null)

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
  return {
    mood: pickMood(plan),
    room: readRoom(plan),
    place: plan.place,
    words: plan.wish,
    ...readSound(plan),
  }
}

export function writePlan({ mood, room, place, words, ...sound }: Wishes): Schema<'NewPlan'> {
  return {
    ...mood,
    ...writeSound(sound),
    mood_name: room?.name ?? null,
    place,
    summary: room?.summary ?? null,
    tags: room?.tags ?? null,
    wish: words.trim(),
  }
}
