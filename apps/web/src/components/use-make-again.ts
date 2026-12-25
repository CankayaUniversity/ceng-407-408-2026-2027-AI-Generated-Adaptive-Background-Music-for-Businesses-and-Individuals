import { useTranslations } from 'next-intl'
import { useRef } from 'react'

import { api } from '@/lib/api/browser'
import { useFailureText } from '@/lib/use-failure-text'

import { useMessages } from './use-messages'

export function useMakeAgain(songId: string, title: string) {
  const text = useTranslations('song')
  const describeFailure = useFailureText()
  const { showMessage, showProblem } = useMessages()
  const requestId = useRef<string>(null)

  const repetition = api.useMutation('post', '/api/songs/{song_id}/again', {
    onSuccess: ({ failure }) => {
      requestId.current = null
      showMessage(failure ? describeFailure(failure) : text('againStarted', { title }))
    },
    onError: showProblem,
  })

  return {
    isWaiting: repetition.isPending,

    makeAgain: () => {
      requestId.current ??= crypto.randomUUID()

      repetition.mutate({
        params: { path: { song_id: songId } },
        body: { request_id: requestId.current },
      })
    },
  }
}
