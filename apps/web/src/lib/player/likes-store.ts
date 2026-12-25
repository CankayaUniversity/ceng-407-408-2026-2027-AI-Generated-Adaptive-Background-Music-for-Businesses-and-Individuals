import { createStore } from 'zustand/vanilla'

import type { Song } from './song'

type Like = {
  isLiked: boolean
  savedLike: boolean
}

type Likes = {
  likes: Readonly<Record<string, Like>>
  toggleLike: (song: Song) => Promise<void>
}

type SaveLike = (songId: string, isLiked: boolean) => Promise<void>

export function readLike({ is_liked: isLiked }: Song): Like {
  return { isLiked, savedLike: isLiked }
}

export function createLikesStore(saveLike: SaveLike) {
  return createStore<Likes>()((set, get) => {
    const songsInWork = new Set<string>()

    const findLike = (song: Song) => get().likes[song.id] ?? readLike(song)

    function change(song: Song, changed: Partial<Like>) {
      const like = { ...findLike(song), ...changed }

      set(({ likes }) => ({ likes: { ...likes, [song.id]: like } }))
    }

    async function save(song: Song) {
      const { isLiked, savedLike } = findLike(song)

      if (isLiked !== savedLike) {
        await saveLike(song.id, isLiked)
        change(song, { savedLike: isLiked })
        await save(song)
      }
    }

    return {
      likes: {},

      toggleLike: async (song) => {
        change(song, { isLiked: !findLike(song).isLiked })

        if (songsInWork.has(song.id)) {
          return
        }

        songsInWork.add(song.id)

        try {
          await save(song)
        } catch (problem) {
          change(song, { isLiked: findLike(song).savedLike })

          throw problem
        } finally {
          songsInWork.delete(song.id)
        }
      },
    }
  })
}
