import { useStore } from 'zustand'

import { createLikesStore, readLike } from './likes-store'
import { player } from './player'
import type { Song } from './song'
import { saveLike } from './songs-api'

const likes = createLikesStore(async (songId, isLiked) => {
  await saveLike(songId, isLiked)
  player.getState().likeSong(songId, isLiked)
})

export const { toggleLike } = likes.getState()

export function useIsLiked(song: Song): boolean {
  const changed = useStore(likes, (state) => state.likes[song.id])

  return (changed ?? readLike(song)).isLiked
}
