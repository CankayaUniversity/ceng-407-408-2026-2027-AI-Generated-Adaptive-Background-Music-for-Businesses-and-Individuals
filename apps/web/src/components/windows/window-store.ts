import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

import type { Schema } from '@/lib/api/schema-type'

import type { SongOrPlaylist, Thing } from './thing'

type Song = Schema<'SongCard'>

export type Window =
  | { name: 'playlist'; songs: readonly Song[] }
  | { name: 'share'; thing: Thing }
  | { name: 'audience'; thing: SongOrPlaylist }
  | { name: 'report'; thing: Thing }
  | { name: 'rename'; song: Song }
  | { name: 'delete'; song: Song; onDeleted?: (() => void) | undefined }

type WindowState = {
  window: Window | null
  number: number
  isOpen: boolean
}

const windows = createStore<WindowState>()(() => ({ window: null, number: 0, isOpen: false }))

export function openWindow(window: Window) {
  windows.setState(({ number }) => ({ window, number: number + 1, isOpen: true }))
}

export function closeWindow() {
  windows.setState({ isOpen: false })
}

export function useWindow(): WindowState {
  return useStore(windows)
}
