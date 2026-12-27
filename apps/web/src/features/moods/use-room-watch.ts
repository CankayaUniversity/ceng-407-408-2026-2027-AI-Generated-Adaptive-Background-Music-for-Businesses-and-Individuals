import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent, useState } from 'react'

import { useMessages } from '@/components/use-messages'
import { ApiProblem, ConnectionProblem } from '@/lib/api/problem'
import { useProblemText } from '@/lib/api/use-problem-text'
import { player } from '@/lib/player/player'

import { failCamera, stopAutomaticMode, stopCamera } from './camera-store'
import { createRoomFollower, type RoomNews } from './follow-room'
import { takePhotos } from './take-photos'
import { isPhotoRefused } from './use-room-reading'

type WatchState = { name: RoomNews } | { name: 'problem'; problem: unknown }

const statusesForThePerson = [401, 403]

export function useRoomWatch(video: HTMLVideoElement | undefined, seconds: number): string {
  const text = useTranslations('mood.automatic.watch')
  const describe = useProblemText()
  const router = useRouter()
  const { showMessage, showProblem } = useMessages()
  const [follow] = useState(createRoomFollower)
  const [state, setState] = useState<WatchState>({ name: 'fine' })

  const leaveMusic = useEffectEvent(() => {
    stopAutomaticMode()
    showMessage(text('byHand'))
  })

  const explain = useEffectEvent((problem: unknown) => {
    if (problem instanceof ApiProblem && statusesForThePerson.includes(problem.status)) {
      stopCamera()
      showProblem(problem)

      if (isPhotoRefused(problem)) {
        router.refresh()
      }
    } else if (problem instanceof ApiProblem || problem instanceof ConnectionProblem) {
      setState({ name: 'problem', problem })
    } else {
      failCamera(problem)
    }
  })

  useEffect(() => {
    const stopListening = player.subscribe((now, before) => {
      if (before.followsRoom && !now.followsRoom) {
        leaveMusic()
      }
    })

    return () => {
      stopListening()
      player.getState().leaveRoom()
    }
  }, [])

  useEffect(() => {
    if (!video) {
      return
    }

    return takePhotos({
      video,
      seconds,
      onError: failCamera,
      onPhoto: async (photo, signal) => {
        try {
          setState({ name: await follow(photo, signal) })
        } catch (problem) {
          if (!signal.aborted) {
            explain(problem)
          }
        }
      },
    })
  }, [video, seconds, follow])

  return state.name === 'problem' ? describe(state.problem) : text(state.name)
}
