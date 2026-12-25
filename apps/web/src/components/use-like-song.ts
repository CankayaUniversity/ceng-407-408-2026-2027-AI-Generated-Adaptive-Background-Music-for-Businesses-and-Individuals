import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'

import { writeLoginAddress } from '@/lib/addresses'
import { reportUnknown } from '@/lib/api/problem'
import { toggleLike, useIsLiked } from '@/lib/player/likes'
import type { Song } from '@/lib/player/song'
import { useMe } from '@/lib/session/session-provider'

import { useMessages } from './use-messages'

export function useLikeSong(song: Song) {
  const isVisitor = useMe() === null
  const login = writeLoginAddress(usePathname())
  const router = useRouter()
  const { showProblem } = useMessages()
  const [pressedId, setPressedId] = useState<string | null>(null)

  return {
    isLiked: useIsLiked(song),
    wasPressed: pressedId === song.id,

    likeOrUnlike: () => {
      if (isVisitor) {
        router.push(login)
      } else {
        setPressedId(song.id)

        toggleLike(song).catch((problem: unknown) => {
          reportUnknown(problem)
          showProblem(problem)
        })
      }
    },
  }
}
