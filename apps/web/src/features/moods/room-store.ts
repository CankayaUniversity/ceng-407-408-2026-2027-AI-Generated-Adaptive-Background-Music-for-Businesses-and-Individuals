import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

import { isSameMood, pickMood, type Mood, type RoomMood } from '@/lib/mood'

import { stopAutomaticMode } from './camera-store'

type Origin = 'new photo' | 'other'

export type Room = {
  found: RoomMood
  chosen: Mood
  origin: Origin
}

const rooms = createStore<{ room: Room | null }>()(() => ({ room: null }))

export function showRoom(found: RoomMood, origin: Origin) {
  rooms.setState({ room: { found, chosen: pickMood(found), origin } })
}

export function chooseRoom(found: RoomMood, origin: Origin = 'other') {
  stopAutomaticMode()
  showRoom(found, origin)
}

export function changeRoom(chosen: Mood) {
  stopAutomaticMode()
  rooms.setState(({ room }) => ({ room: room && { ...room, chosen: pickMood(chosen) } }))
}

export function isChanged({ found, chosen }: Room): boolean {
  return !isSameMood(found, chosen)
}

export function useRoom(): Room | null {
  return useStore(rooms, ({ room }) => room)
}
