import { useMutation } from '@tanstack/react-query'

import { api, browserApi } from '@/lib/api/browser'
import { hasCode } from '@/lib/api/problem'

import { analyzePhoto } from './analyze-photo'
import { chooseRoom } from './room-store'

export type RoomReading = ReturnType<typeof useRoomReading>

export const isPhotoRefused = (problem: unknown) => hasCode(problem, 'photo_not_allowed')

export function useRoomReading() {
  const ofWords = api.useMutation('post', '/api/moods/words')

  const ofPhoto = useMutation({
    mutationFn: (photo: Blob) => analyzePhoto(photo, { client: browserApi }),
    gcTime: 0,
  })

  function forget() {
    ofPhoto.reset()
    ofWords.reset()
  }

  return {
    source: ofPhoto.isPending ? 'photo' : ofWords.isPending ? 'words' : null,
    problem: ofPhoto.error ?? ofWords.error,
    forget,

    readPhoto: (photo: Blob, onDone: () => void) => {
      forget()

      ofPhoto.mutate(photo, {
        onSuccess: (mood) => {
          chooseRoom(mood, 'new photo')
          onDone()
        },
      })
    },

    readWords: (words: string) => {
      forget()
      ofWords.mutate({ body: { words } }, { onSuccess: (mood) => chooseRoom(mood) })
    },
  } as const
}
