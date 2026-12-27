import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

import { isSameMood, pickMood, type Mood, type RoomMood } from '@/lib/mood'

import { stopAutomaticMode } from './camera-store'

export type Room = {
  found: RoomMood
  chosen: Mood
}

const rooms = createStore<{ room: Room | null }>()(() => ({ room: null }))

export function showRoom(found: RoomMood) {
  rooms.setState({ room: { found, chosen: pickMood(found) } })
}

export function chooseRoom(found: RoomMood) {
  stopAutomaticMode()
  showRoom(found)
}

export function forgetRoom() {
  rooms.setState({ room: null })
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
