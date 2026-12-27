import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

import type { Schema } from './api/schema-type'

export type OpenedMedia = {
  tile: string
  address: string
  title: string
  covers: readonly Schema<'CoverSong'>[]
}

type OpenedState = {
  media: OpenedMedia | null
}

const opened = createStore<OpenedState>()(() => ({ media: null }))

export function openMedia(media: OpenedMedia) {
  opened.setState({ media })
}

export function useOpenedMedia(): OpenedMedia | null {
  return useStore(opened, ({ media }) => media)
}
